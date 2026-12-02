from django.conf import settings
from django.db import models
import uuid
from pathlib import Path

def evidence_path(instance, filename):
    return f"evidence/{uuid.uuid4().hex}{Path(filename).suffix.lower()}"

class Project(models.Model):
    name = models.CharField(max_length=160)
    location = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="projects")
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ["-created_at"]

class Commitment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        IN_PROGRESS = "in_progress", "En curso"
        COMPLETED = "completed", "Completado"
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="commitments")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    assignee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    priority = models.CharField(max_length=10, choices=[("high", "Alta"), ("medium", "Media"), ("low", "Baja")], default="medium")
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ["due_date", "id"]

class Evidence(models.Model):
    commitment = models.ForeignKey(Commitment, on_delete=models.CASCADE, related_name="evidence")
    file = models.FileField(upload_to=evidence_path)
    filename = models.CharField(max_length=255)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)

class AuditEntry(models.Model):
    commitment = models.ForeignKey(Commitment, on_delete=models.CASCADE, related_name="history")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    message = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ["-created_at"]

class Reminder(models.Model):
    commitment = models.ForeignKey(Commitment, on_delete=models.CASCADE)
    due_date = models.DateField()
    sent_at = models.DateTimeField(null=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["commitment", "due_date"], name="unique_due_reminder")]
