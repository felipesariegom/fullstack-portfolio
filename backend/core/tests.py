from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

class AuthTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user("owner", password="test-password-long")
        self.client = APIClient(enforce_csrf_checks=True)
    def test_login_requires_csrf(self):
        response = self.client.post("/api/v1/auth/login/", {"username":"owner","password":"test-password-long"}, format="json")
        self.assertEqual(response.status_code, 403)
    def test_session_login_and_logout(self):
        token = self.client.get("/api/v1/auth/csrf/").json()["csrfToken"]
        response = self.client.post("/api/v1/auth/login/", {"username":"owner","password":"test-password-long"}, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 200)
        token = self.client.get("/api/v1/auth/csrf/").json()["csrfToken"]
        self.assertEqual(self.client.post("/api/v1/auth/logout/", HTTP_X_CSRFTOKEN=token).status_code, 204)
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 403)
    def test_anonymous_cannot_list_projects(self):
        self.assertEqual(self.client.get("/api/v1/ekotrack/projects/").status_code, 403)
