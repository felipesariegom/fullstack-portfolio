import json
import time
import uuid
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, mixins
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from .models import Endpoint, Event
from .serializers import EndpointSerializer, EventSerializer, EndpointCreatedSerializer, SimulationSerializer, IngressSerializer, ReceiptSerializer
from drf_spectacular.utils import extend_schema, OpenApiParameter
from .services import accept_event, sign
from .tasks import MAX_ATTEMPTS

class IngressThrottle(AnonRateThrottle):
    scope = "ingress"

class EndpointViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Endpoint.objects.none()
    serializer_class = EndpointSerializer
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Endpoint.objects.none()
        return Endpoint.objects.filter(owner=self.request.user)
    @extend_schema(responses={201: EndpointCreatedSerializer})
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        endpoint = serializer.save(owner=request.user)
        return Response({**serializer.data, "secret": endpoint.secret}, status=201)
    @extend_schema(request=SimulationSerializer, responses={202: EventSerializer})
    @action(detail=True, methods=["post"])
    def simulate(self, request, pk=None):
        endpoint = self.get_object()
        failures = request.data.get("simulate_failures", 0)
        if type(failures) is not int or not 0 <= failures <= 5:
            raise ValidationError("simulate_failures debe estar entre 0 y 5.")
        body = json.dumps({"type": "shipment.updated", "simulate_failures": failures, "data": {"reference": "DEMO-2048", "status": "in_transit"}}).encode()
        stamp = int(time.time())
        event, _ = accept_event(endpoint, body, stamp, sign(endpoint.secret, stamp, body), str(uuid.uuid4()))
        return Response(EventSerializer(event).data, status=202)

class EventViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Event.objects.none()
    serializer_class = EventSerializer
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Event.objects.none()
        qs = Event.objects.filter(endpoint__owner=self.request.user).select_related("endpoint").prefetch_related("attempts")
        if self.request.query_params.get("status"):
            qs = qs.filter(status=self.request.query_params["status"])
        return qs
    @extend_schema(request=None, responses=EventSerializer)
    @action(detail=True, methods=["post"])
    def retry(self, request, pk=None):
        with transaction.atomic():
            event = self.get_queryset().select_for_update().get(pk=self.get_object().pk)
            if event.status not in ["pending", "retrying"] or event.attempt_count >= MAX_ATTEMPTS:
                raise ValidationError("El evento terminó o agotó los 5 intentos. Envía un evento nuevo.")
            event.next_attempt_at = timezone.now()
            event.save(update_fields=["next_attempt_at"])
        return Response(EventSerializer(event).data)

@extend_schema(request=IngressSerializer, responses={200: ReceiptSerializer, 202: ReceiptSerializer}, parameters=[OpenApiParameter(name="X-Timestamp", location="header", required=True, type=int), OpenApiParameter(name="X-Signature", location="header", required=True, type=str), OpenApiParameter(name="X-Event-Id", location="header", required=True, type=str)])
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([IngressThrottle])
def ingress(request, endpoint_id):
    endpoint = get_object_or_404(Endpoint, pk=endpoint_id)
    event, created = accept_event(endpoint, request.body, request.headers.get("X-Timestamp"), request.headers.get("X-Signature", ""), request.headers.get("X-Event-Id", ""))
    return Response({"id": event.pk, "duplicate": not created}, status=202 if created else 200)
