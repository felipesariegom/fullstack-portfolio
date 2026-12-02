from datetime import timedelta
from celery import shared_task
from django.db import transaction
from django.utils import timezone
from .models import Event, Attempt

MAX_ATTEMPTS = 5

@shared_task
def process_event(event_id):
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.status not in ["pending", "retrying"] or event.next_attempt_at > timezone.now() or event.attempt_count >= MAX_ATTEMPTS:
            return event.status
        event.attempt_count += 1
        fail = event.attempt_count <= event.payload.get("simulate_failures", 0)
        Attempt.objects.create(event=event, number=event.attempt_count, status_code=503 if fail else 200, message="Proveedor simulado no disponible." if fail else "Evento procesado por el proveedor simulado.")
        event.status = ("failed" if event.attempt_count >= MAX_ATTEMPTS else "retrying") if fail else "delivered"
        event.next_attempt_at = timezone.now() + timedelta(seconds=30 * 2 ** (event.attempt_count - 1))
        event.save(update_fields=["attempt_count", "status", "next_attempt_at"])
        return event.status

@shared_task
def process_due_events():
    ids = list(Event.objects.filter(status__in=["pending", "retrying"], next_attempt_at__lte=timezone.now(), attempt_count__lt=MAX_ATTEMPTS).values_list("id", flat=True)[:100])
    for event_id in ids:
        process_event.delay(event_id)
    return len(ids)
