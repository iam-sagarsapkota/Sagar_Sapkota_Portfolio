from datetime import timedelta

from django.conf import settings
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.contact.models import ContactMessage
from apps.profiles.models import Profile, SocialLink
from apps.profiles.serializers import PublicProfileSerializer, PublicSocialLinkSerializer
from apps.projects.models import Project
from apps.skills.models import Skill

from .models import AuditLog, SiteSettings
from .permissions import IsStaffWithOTP
from .public import PublicAPIView
from .serializers import AdminSiteSettingsSerializer, AuditLogSerializer, PublicSiteSettingsSerializer
from .throttles import AdminThrottle
from .viewsets import SingletonAdminViewSet


class PublicSiteView(PublicAPIView):
    cache_key = "site"

    def build(self, request, **kwargs):
        return {
            "settings": PublicSiteSettingsSerializer(SiteSettings.load()).data,
            "profile": PublicProfileSerializer(Profile.load()).data,
            "social_links": PublicSocialLinkSerializer(SocialLink.objects.filter(is_published=True), many=True).data,
            # Public by design: Turnstile site keys are embedded in every page.
            "turnstile_site_key": settings.TURNSTILE_SITE_KEY,
        }


class AdminSiteSettingsViewSet(SingletonAdminViewSet):
    model = SiteSettings
    serializer_class = AdminSiteSettingsSerializer


class AuditLogPagination(PageNumberPagination):
    page_size = 50


class AdminAuditLogViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]
    serializer_class = AuditLogSerializer
    pagination_class = AuditLogPagination
    queryset = AuditLog.objects.select_related("actor")


class AdminOverviewView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def get(self, request):
        since = timezone.now() - timedelta(days=30)
        per_day = (
            ContactMessage.objects.filter(created_at__gte=since, is_spam=False)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(count=Count("id"))
            .order_by("day")
        )
        return Response(
            {
                "unread_messages": ContactMessage.objects.filter(is_read=False, is_spam=False).count(),
                "total_messages": ContactMessage.objects.filter(is_spam=False).count(),
                "projects": Project.objects.count(),
                "published_projects": Project.objects.filter(is_published=True).count(),
                "skills": Skill.objects.count(),
                "messages_per_day": [{"day": r["day"].isoformat(), "count": r["count"]} for r in per_day],
                "recent_activity": AuditLogSerializer(AuditLog.objects.select_related("actor")[:10], many=True).data,
            }
        )
