from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Project, Commitment, Evidence, AuditEntry

class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = ["id", "name", "location", "description", "owner", "created_at"]
        read_only_fields = ["owner", "created_at"]

class EvidenceSerializer(serializers.ModelSerializer):
    download_url = serializers.SerializerMethodField()
    class Meta:
        model = Evidence
        fields = ["id", "commitment", "filename", "created_at", "download_url"]
    def get_download_url(self, obj) -> str:
        return f"/api/v1/ekotrack/evidence/{obj.pk}/download/"

class AuditSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.username", read_only=True)
    class Meta:
        model = AuditEntry
        fields = ["id", "actor_name", "message", "created_at"]

class CommitmentSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    assignee_name = serializers.CharField(source="assignee.first_name", read_only=True)
    evidence = EvidenceSerializer(many=True, read_only=True)
    history = AuditSerializer(many=True, read_only=True)
    class Meta:
        model = Commitment
        fields = ["id", "project", "project_name", "title", "description", "assignee", "assignee_name", "due_date", "status", "priority", "evidence", "history"]
    def validate_project(self, value):
        if value.owner_id != self.context["request"].user.pk:
            raise serializers.ValidationError("Solo puedes gestionar proyectos propios.")
        return value
    def validate_assignee(self, value):
        # Accounts are provisioned by administrators, never via public registration.
        if not value.is_active:
            raise serializers.ValidationError("Responsable inactivo.")
        return value

class UploadSerializer(serializers.Serializer):
    file = serializers.FileField()

class MemberSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
