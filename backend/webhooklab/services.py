import hashlib
import hmac
import json
import time
from django.db import transaction
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from .models import Event

def sign(secret, timestamp, body):
    return hmac.new(secret.encode(), str(timestamp).encode() + b"." + body, hashlib.sha256).hexdigest()

def accept_event(endpoint, body, timestamp, signature, external_id):
    try:
        stamp = int(timestamp)
    except (TypeError, ValueError):
        raise AuthenticationFailed("Timestamp inválido.")
    if abs(time.time() - stamp) > 300:
        raise AuthenticationFailed("Firma expirada.")
    if not isinstance(signature, str) or not hmac.compare_digest(sign(endpoint.secret, stamp, body), signature):
        raise AuthenticationFailed("Firma inválida.")
    if not external_id or len(external_id) > 120:
        raise ValidationError("X-Event-Id es obligatorio (máximo 120 caracteres).")
    if len(body) > 65536:
        raise ValidationError("El evento excede 64 KB.")
    try:
        payload = json.loads(body)
    except (ValueError, UnicodeDecodeError):
        raise ValidationError("JSON inválido.")
    if not isinstance(payload, dict):
        raise ValidationError("El payload debe ser un objeto JSON.")
    event_type = payload.get("type")
    if not isinstance(event_type, str) or not event_type or len(event_type) > 100:
        raise ValidationError("type es obligatorio (máximo 100 caracteres).")
    failures = payload.get("simulate_failures", 0)
    if type(failures) is not int or not 0 <= failures <= 5:
        raise ValidationError("simulate_failures debe estar entre 0 y 5.")
    with transaction.atomic():
        event, created = Event.objects.get_or_create(endpoint=endpoint, external_id=external_id, defaults={"event_type": event_type, "payload": payload})
    # Durable inbox: beat discovers committed rows; broker downtime cannot lose an event.
    return event, created
