from django.urls import include, path
from rest_framework.routers import DefaultRouter
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from core.views import csrf, login_view, logout_view, me, health
from ekotrack.views import ProjectViewSet, CommitmentViewSet, EvidenceViewSet, members
from webhooklab.views import EndpointViewSet, EventViewSet, ingress

router = DefaultRouter()
router.register("ekotrack/projects", ProjectViewSet, basename="project")
router.register("ekotrack/commitments", CommitmentViewSet, basename="commitment")
router.register("ekotrack/evidence", EvidenceViewSet, basename="evidence")
router.register("webhooklab/endpoints", EndpointViewSet, basename="endpoint")
router.register("webhooklab/events", EventViewSet, basename="event")
urlpatterns = [
    path("api/health/", health),
    path("api/v1/auth/csrf/", csrf),
    path("api/v1/auth/login/", login_view),
    path("api/v1/auth/logout/", logout_view),
    path("api/v1/auth/me/", me),
    path("api/v1/ekotrack/members/", members),
    path("api/v1/webhooklab/ingress/<uuid:endpoint_id>/", ingress),
    path("api/v1/", include(router.urls)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema")),
]
