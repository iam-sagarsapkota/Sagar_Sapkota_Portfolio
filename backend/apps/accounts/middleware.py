from django.utils import timezone

from .models import UserSession

TOUCH_INTERVAL_SECONDS = 300


class SessionActivityMiddleware:
    """Ends sessions that were revoked and keeps last_seen roughly current."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user = getattr(request, "user", None)
        key = request.session.session_key if hasattr(request, "session") else None
        if user is not None and user.is_authenticated and key:
            tracked = UserSession.objects.filter(session_key=key, user=user).only("id", "last_seen").first()
            if tracked is None:
                # Session was revoked from the dashboard (or predates tracking).
                request.session.flush()
                from django.contrib.auth.models import AnonymousUser

                request.user = AnonymousUser()
            elif (timezone.now() - tracked.last_seen).total_seconds() > TOUCH_INTERVAL_SECONDS:
                UserSession.objects.filter(pk=tracked.pk).update(last_seen=timezone.now())
        return self.get_response(request)
