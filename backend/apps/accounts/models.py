from django.conf import settings
from django.db import models


class UserSession(models.Model):
    """Tracks dashboard sessions so they can be listed and revoked."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="tracked_sessions", on_delete=models.CASCADE)
    session_key = models.CharField(max_length=64, unique=True)
    ip_hash = models.CharField(max_length=64, blank=True)
    user_agent = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-last_seen"]

    def __str__(self) -> str:
        return f"{self.user} session ({self.last_seen:%Y-%m-%d})"
