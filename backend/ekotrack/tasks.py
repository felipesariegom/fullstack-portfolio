from datetime import timedelta
from celery import shared_task
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from .models import Commitment, Reminder

@shared_task
def send_due_reminders():
    today = timezone.localdate()
    commitments = Commitment.objects.filter(due_date__lte=today + timedelta(days=3)).exclude(status="completed").select_related("assignee")
    sent = 0
    for item in commitments:
        if not item.assignee.email:
            continue
        with transaction.atomic():
            Reminder.objects.get_or_create(commitment=item, due_date=item.due_date)
            reminder = Reminder.objects.select_for_update().get(commitment=item, due_date=item.due_date)
            if reminder.sent_at:
                continue
            # At-least-once email delivery: an SMTP success followed by DB rollback may duplicate.
            send_mail(f"EkoTrack: {item.title}", f"Vencimiento: {item.due_date}", None, [item.assignee.email])
            reminder.sent_at = timezone.now()
            reminder.save(update_fields=["sent_at"])
            sent += 1
    return sent
