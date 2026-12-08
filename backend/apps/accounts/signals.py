from django.contrib.auth.signals import user_logged_in, user_logged_out, user_login_failed
from django.dispatch import receiver

from apps.core.audit import log_action
from apps.core.ip import request_ip_hash

from .models import UserSession


@receiver(user_logged_in)
def track_login(sender, request, user, **kwargs):
    if request is None or not hasattr(request, "session"):
        return
    if not request.session.session_key:
        request.session.save()
    UserSession.objects.update_or_create(
        session_key=request.session.session_key,
        defaults={
            "user": user,
            "ip_hash": request_ip_hash(request),
            "user_agent": request.META.get("HTTP_USER_AGENT", "")[:300],
        },
    )
    log_action(request, "login", user)


@receiver(user_logged_out)
def untrack_logout(sender, request, user, **kwargs):
    if request is not None and hasattr(request, "session") and request.session.session_key:
        UserSession.objects.filter(session_key=request.session.session_key).delete()
    if user is not None and request is not None:
        log_action(request, "logout", user)


@receiver(user_login_failed)
def audit_failed_login(sender, credentials, request=None, **kwargs):
    if request is not None:
        log_action(
            request,
            "login_failed",
            model="auth.User",
            changes={"username": str(credentials.get("username", ""))[:150]},
        )
