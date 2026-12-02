import os
from datetime import timedelta
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from django.db import transaction
from ekotrack.models import Project, Commitment, AuditEntry
from webhooklab.models import Endpoint

class Command(BaseCommand):
    help = "Seed fictional development data. Requires DEBUG=1 and DEMO_PASSWORD."
    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Seed is restricted to DEBUG=1 environments.")
        password = os.getenv("DEMO_PASSWORD")
        if not password or len(password) < 12:
            raise CommandError("Set DEMO_PASSWORD to at least 12 characters.")
        User = get_user_model()
        owner, created = User.objects.get_or_create(username="felipe", defaults={"first_name": "Felipe", "email": "felipe@example.invalid", "is_staff": True})
        if created:
            owner.set_password(password)
            owner.save()
        member, created = User.objects.get_or_create(username="maria", defaults={"first_name": "María Torres", "email": "maria@example.invalid"})
        if created:
            member.set_password(password)
            member.save()
        names = [("Parque solar Los Aromos", "Región de Coquimbo"), ("Planta de tratamiento Río Claro", "Región del Maule"), ("Centro logístico El Arrayán", "Región Metropolitana")]
        projects = [Project.objects.get_or_create(name=name, owner=owner, defaults={"location": location})[0] for name, location in names]
        titles = ["Monitoreo de calidad de agua", "Informe de gestión de residuos", "Inspección de barreras acústicas", "Registro de consumo energético", "Plan de restauración vegetal", "Actualización de matriz ambiental", "Muestreo de material particulado", "Capacitación de manejo de residuos"]
        for i, title in enumerate(titles):
            item, created = Commitment.objects.get_or_create(project=projects[i % 3], title=title, defaults={"assignee": member if i % 2 else owner, "due_date": timezone.localdate()+timedelta(days=[-2,2,5,8,-5,14,3,20][i]), "status": ["pending","in_progress","pending","completed","completed","pending","in_progress","completed"][i], "priority":"high" if i%3==0 else "medium", "description":"Registrar el cumplimiento y adjuntar sus antecedentes de respaldo."})
            if created:
                AuditEntry.objects.create(commitment=item, actor=owner, message="Compromiso creado.")
        Endpoint.objects.get_or_create(owner=owner, name="Proveedor logístico")
        self.stdout.write(self.style.SUCCESS("Demo ready: users felipe and maria. Existing passwords were preserved."))
