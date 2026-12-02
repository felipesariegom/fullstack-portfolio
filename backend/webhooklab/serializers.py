from rest_framework import serializers
from .models import Endpoint, Event, Attempt

class EndpointSerializer(serializers.ModelSerializer):
    class Meta:
        model = Endpoint
        fields = ["id", "name", "created_at"]
        read_only_fields = ["id", "created_at"]

class AttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attempt
        fields = ["number", "status_code", "message", "created_at"]

class EventSerializer(serializers.ModelSerializer):
    endpoint_name = serializers.CharField(source="endpoint.name", read_only=True)
    attempts = AttemptSerializer(many=True, read_only=True)
    class Meta:
        model = Event
        fields = ["id", "endpoint", "endpoint_name", "external_id", "event_type", "payload", "status", "attempt_count", "next_attempt_at", "received_at", "attempts"]

class EndpointCreatedSerializer(EndpointSerializer):
    secret = serializers.CharField(read_only=True)
    class Meta(EndpointSerializer.Meta):
        fields = EndpointSerializer.Meta.fields + ["secret"]

class SimulationSerializer(serializers.Serializer):
    simulate_failures = serializers.IntegerField(min_value=0, max_value=5, default=0)

class IngressSerializer(serializers.Serializer):
    type = serializers.CharField(max_length=100)
    simulate_failures = serializers.IntegerField(min_value=0, max_value=5, default=0)
    data = serializers.JSONField(required=False)

class ReceiptSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    duplicate = serializers.BooleanField()
