import tempfile
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient
from .models import Project, Commitment, AuditEntry, Reminder
from .tasks import send_due_reminders

class CommitmentTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user("owner", email="owner@example.invalid")
        self.member = User.objects.create_user("member", email="member@example.invalid")
        self.outsider = User.objects.create_user("outsider")
        self.project = Project.objects.create(name="Solar",location="Coquimbo",owner=self.owner)
        self.item = Commitment.objects.create(project=self.project, title="Water sampling",assignee=self.member,due_date=timezone.localdate())
        self.client = APIClient()
    def login(self,user):
        self.client.force_authenticate(user)
    def test_cross_account_isolation(self):
        self.login(self.outsider)
        self.assertEqual(self.client.get("/api/v1/ekotrack/commitments/").json()["count"], 0)
        self.assertEqual(self.client.patch(f"/api/v1/ekotrack/commitments/{self.item.pk}/",{"status":"completed"}).status_code,404)
    def test_assignee_can_change_status_with_history(self):
        self.login(self.member)
        response=self.client.patch(f"/api/v1/ekotrack/commitments/{self.item.pk}/",{"status":"completed"})
        self.assertEqual(response.status_code,200)
        self.item.refresh_from_db()
        self.assertEqual(self.item.status,"completed")
        self.assertEqual(AuditEntry.objects.filter(commitment=self.item).count(),1)
    def test_assignee_cannot_reassign(self):
        self.login(self.member)
        self.assertEqual(self.client.patch(f"/api/v1/ekotrack/commitments/{self.item.pk}/",{"assignee":self.outsider.pk}).status_code,403)
    def test_cannot_create_under_someone_elses_project(self):
        self.login(self.outsider)
        response=self.client.post("/api/v1/ekotrack/commitments/",{"project":self.project.pk,"title":"Intrusion","assignee":self.outsider.pk,"due_date":"2027-01-01"})
        self.assertEqual(response.status_code,400)
    def test_owner_can_create_and_search(self):
        self.login(self.owner)
        response=self.client.post("/api/v1/ekotrack/commitments/",{"project":self.project.pk,"title":"Noise monitoring","assignee":self.member.pk,"due_date":"2027-01-01"})
        self.assertEqual(response.status_code,201)
        self.assertEqual(self.client.get("/api/v1/ekotrack/commitments/?search=Noise").json()["count"],1)
    def test_assignee_cannot_edit_project(self):
        self.login(self.member)
        self.assertEqual(self.client.patch(f"/api/v1/ekotrack/projects/{self.project.pk}/",{"name":"Changed"}).status_code,403)
    def test_evidence_download_checks_access(self):
        with tempfile.TemporaryDirectory() as root, override_settings(MEDIA_ROOT=root):
            self.login(self.member)
            response=self.client.post(f"/api/v1/ekotrack/commitments/{self.item.pk}/upload/",{"file":SimpleUploadedFile("report.txt",b"Evidence")},format="multipart")
            self.assertEqual(response.status_code,201)
            url=response.json()["download_url"]
            self.assertEqual(b"".join(self.client.get(url).streaming_content),b"Evidence")
            self.login(self.outsider)
            self.assertEqual(self.client.get(url).status_code,404)
    def test_rejects_executable_upload(self):
        self.login(self.member)
        response=self.client.post(f"/api/v1/ekotrack/commitments/{self.item.pk}/upload/",{"file":SimpleUploadedFile("evil.html",b"<script/>")},format="multipart")
        self.assertEqual(response.status_code,400)
    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_reminders_are_deduplicated(self):
        self.assertEqual(send_due_reminders(),1)
        self.assertEqual(send_due_reminders(),0)
        self.assertEqual(Reminder.objects.filter(sent_at__isnull=False).count(),1)
