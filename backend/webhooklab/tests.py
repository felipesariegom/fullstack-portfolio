import json
import time
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from .models import Endpoint, Event
from .services import sign
from .tasks import process_event

class WebhookTests(TestCase):
    def setUp(self):
        self.owner=get_user_model().objects.create_user("owner")
        self.other=get_user_model().objects.create_user("other")
        self.endpoint=Endpoint.objects.create(owner=self.owner,name="Provider")
        self.url=f"/api/v1/webhooklab/ingress/{self.endpoint.pk}/"
        self.client=APIClient()
    def send(self,payload=None,event_id="evt-1",timestamp=None,signature=None):
        body=json.dumps(payload or {"type":"shipment.updated","simulate_failures":0}).encode()
        stamp=timestamp or int(time.time())
        return self.client.post(self.url,body,content_type="application/json",HTTP_X_TIMESTAMP=str(stamp),HTTP_X_SIGNATURE=signature if signature is not None else sign(self.endpoint.secret,stamp,body),HTTP_X_EVENT_ID=event_id)
    def test_valid_signature_accepts_event(self):
        self.assertEqual(self.send().status_code,202)
        self.assertEqual(Event.objects.count(),1)
    def test_duplicate_is_acknowledged_once(self):
        self.send()
        response=self.send()
        self.assertEqual(response.status_code,200)
        self.assertTrue(response.json()["duplicate"])
        self.assertEqual(Event.objects.count(),1)
    def test_invalid_signature_rejected(self):
        self.assertEqual(self.send(signature="invalid").status_code,403)
        self.assertEqual(Event.objects.count(),0)
    def test_expired_signature_rejected(self):
        self.assertEqual(self.send(timestamp=int(time.time())-600).status_code,403)
    def test_invalid_payload_rejected(self):
        self.assertEqual(self.send({"type":"x","simulate_failures":"forever"}).status_code,400)
        self.assertEqual(self.send({"type":"x","simulate_failures":True}).status_code,400)
    def test_payload_tampering_rejected(self):
        body=b'{"type":"original"}'
        stamp=int(time.time())
        sig=sign(self.endpoint.secret,stamp,body)
        self.assertEqual(self.send({"type":"changed"},timestamp=stamp,signature=sig).status_code,403)
    def test_retry_recovers_without_double_processing(self):
        self.send({"type":"shipment.updated","simulate_failures":1})
        event=Event.objects.get()
        self.assertEqual(process_event(event.pk),"retrying")
        self.assertEqual(process_event(event.pk),"retrying") # backoff respected
        Event.objects.filter(pk=event.pk).update(next_attempt_at=timezone.now()-timedelta(seconds=1))
        self.assertEqual(process_event(event.pk),"delivered")
        process_event(event.pk)
        event.refresh_from_db()
        self.assertEqual(event.attempt_count,2)
        self.assertEqual(event.attempts.count(),2)
    def test_stops_after_five_attempts(self):
        self.send({"type":"x","simulate_failures":5})
        event=Event.objects.get()
        for _ in range(7):
            Event.objects.filter(pk=event.pk).update(next_attempt_at=timezone.now())
            process_event(event.pk)
        event.refresh_from_db()
        self.assertEqual(event.status,"failed")
        self.assertEqual(event.attempt_count,5)
        self.assertEqual(event.attempts.count(),5)
    def test_owner_isolation_and_secret_visibility(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get("/api/v1/webhooklab/endpoints/").json()["count"],0)
        self.client.force_authenticate(self.owner)
        self.assertNotIn("secret",self.client.get("/api/v1/webhooklab/endpoints/").json()["results"][0])
        response=self.client.post("/api/v1/webhooklab/endpoints/",{"name":"New"})
        self.assertEqual(response.status_code,201)
        self.assertIn("secret",response.json())
    def test_retry_does_not_reset_budget(self):
        self.send()
        event=Event.objects.get()
        Event.objects.filter(pk=event.pk).update(status="failed",attempt_count=5)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(f"/api/v1/webhooklab/events/{event.pk}/retry/").status_code,400)
