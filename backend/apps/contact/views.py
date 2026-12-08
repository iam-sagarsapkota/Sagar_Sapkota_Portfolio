import logging

from rest_framework import mixins, status, viewsets
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.audit import log_action
from apps.core.ip import get_client_ip, hash_ip
from apps.core.models import SiteSettings
from apps.core.permissions import IsStaffWithOTP
from apps.core.throttles import AdminThrottle, ContactThrottle
from apps.core.turnstile import verify_turnstile

from .models import ContactMessage
from .serializers import AdminContactMessageSerializer, ContactSubmissionSerializer
from .tasks import notify_new_message

logger = logging.getLogger(__name__)


class ContactView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [ContactThrottle]

    def post(self, request):
        if not SiteSettings.load().contact_form_enabled:
            return Response(
                {"error": {"code": "disabled", "message": "The contact form is currently closed."}},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        serializer = ContactSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data.get("website"):
            # Honeypot tripped: pretend success so bots learn nothing.
            logger.info("contact honeypot", extra={"event": "contact_honeypot"})
            return Response({"ok": True}, status=status.HTTP_201_CREATED)

        ip = get_client_ip(request)
        if not verify_turnstile(data["turnstile_token"], ip):
            return Response(
                {"error": {"code": "captcha_failed", "message": "Verification failed. Please try again."}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        msg = ContactMessage.objects.create(
            name=data["name"],
            email=data["email"],
            subject=data.get("subject", ""),
            message=data["message"],
            ip_hash=hash_ip(ip),
            user_agent=request.META.get("HTTP_USER_AGENT", "")[:300],
        )
        notify_new_message.enqueue(msg.pk)
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class MessagePagination(PageNumberPagination):
    page_size = 25


class AdminContactMessageViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]
    serializer_class = AdminContactMessageSerializer
    pagination_class = MessagePagination

    def get_queryset(self):
        qs = ContactMessage.objects.all()
        box = self.request.query_params.get("box", "inbox")
        if box == "spam":
            return qs.filter(is_spam=True)
        if box == "unread":
            return qs.filter(is_spam=False, is_read=False)
        return qs.filter(is_spam=False)

    def perform_update(self, serializer):
        instance = serializer.save()
        log_action(self.request, "update", instance, {"is_read": instance.is_read, "is_spam": instance.is_spam})

    def perform_destroy(self, instance):
        log_action(self.request, "delete", instance)
        instance.delete()
