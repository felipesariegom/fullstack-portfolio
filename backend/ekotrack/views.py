from pathlib import Path
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.http import FileResponse
from rest_framework import viewsets
from rest_framework.decorators import action, api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from .models import Project, Commitment, Evidence, AuditEntry
from .serializers import ProjectSerializer, CommitmentSerializer, EvidenceSerializer, UploadSerializer, MemberSerializer
from drf_spectacular.utils import extend_schema
from drf_spectacular.types import OpenApiTypes
from rest_framework.parsers import MultiPartParser

def visible_commitments(user):
    return Commitment.objects.filter(Q(project__owner=user) | Q(assignee=user))

class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.none()
    serializer_class = ProjectSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Project.objects.none()
        return Project.objects.filter(Q(owner=self.request.user) | Q(commitments__assignee=self.request.user)).distinct()
    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
    def perform_update(self, serializer):
        if serializer.instance.owner_id != self.request.user.pk:
            raise PermissionDenied("Solo el propietario puede editar este proyecto.")
        serializer.save()

class CommitmentViewSet(viewsets.ModelViewSet):
    queryset = Commitment.objects.none()
    serializer_class = CommitmentSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Commitment.objects.none()
        qs = visible_commitments(self.request.user).select_related("project", "assignee").prefetch_related("evidence", "history__actor")
        for field in ["project", "status"]:
            value = self.request.query_params.get(field)
            if value:
                if field == "project" and not value.isdigit():
                    raise ValidationError({"project": "Debe ser un número."})
                qs = qs.filter(**{field: value})
        search = self.request.query_params.get("search")
        return qs.filter(title__icontains=search) if search else qs
    @transaction.atomic
    def perform_create(self, serializer):
        commitment = serializer.save()
        AuditEntry.objects.create(commitment=commitment, actor=self.request.user, message="Compromiso creado.")
    @transaction.atomic
    def perform_update(self, serializer):
        obj = serializer.instance
        if obj.project.owner_id != self.request.user.pk and set(serializer.validated_data) - {"status"}:
            raise PermissionDenied("El responsable solo puede cambiar el estado.")
        changes = [f"{field}: {getattr(obj, field)} → {value}" for field, value in serializer.validated_data.items() if getattr(obj, field) != value]
        serializer.save()
        if changes:
            AuditEntry.objects.create(commitment=obj, actor=self.request.user, message="; ".join(changes)[:255])
    @extend_schema(request=UploadSerializer, responses={201: EvidenceSerializer})
    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser])
    def upload(self, request, pk=None):
        commitment = self.get_object()
        file = request.FILES.get("file")
        if not file or file.size > 5 * 1024 * 1024:
            raise ValidationError({"file": "Adjunta un archivo de hasta 5 MB."})
        if Path(file.name).suffix.lower() not in [".pdf", ".png", ".jpg", ".jpeg", ".txt", ".csv"]:
            raise ValidationError({"file": "Formatos permitidos: PDF, PNG, JPG, TXT y CSV."})
        with transaction.atomic():
            evidence = Evidence.objects.create(commitment=commitment, file=file, filename=Path(file.name).name[:255], uploaded_by=request.user)
            AuditEntry.objects.create(commitment=commitment, actor=request.user, message=f"Evidencia adjunta: {evidence.filename}"[:255])
        return Response(EvidenceSerializer(evidence).data, status=201)

class EvidenceViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Evidence.objects.none()
    serializer_class = EvidenceSerializer
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Evidence.objects.none()
        return Evidence.objects.filter(commitment__in=visible_commitments(self.request.user))
    @extend_schema(responses={(200, "application/octet-stream"): OpenApiTypes.BINARY})
    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        evidence = self.get_object()
        return FileResponse(evidence.file.open("rb"), as_attachment=True, filename=evidence.filename, content_type="application/octet-stream")

@extend_schema(responses=MemberSerializer(many=True))
@api_view(["GET"])
def members(request):
    # Only project owners can choose other provisioned accounts.
    if not request.user.is_staff and not Project.objects.filter(owner=request.user).exists():
        users = get_user_model().objects.filter(pk=request.user.pk)
    else:
        users = get_user_model().objects.filter(is_active=True)
    return Response([{"id": u.pk, "name": u.first_name or u.username} for u in users.order_by("username")])
