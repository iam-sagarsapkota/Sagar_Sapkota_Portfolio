from rest_framework.throttling import SimpleRateThrottle

from .ip import get_client_ip


class _IPThrottle(SimpleRateThrottle):
    """Keys on the trusted client IP (CF-Connecting-IP in production)."""

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": get_client_ip(request)}


class PublicReadThrottle(_IPThrottle):
    scope = "public_read"


class ContactThrottle(_IPThrottle):
    scope = "contact"


class LoginThrottle(_IPThrottle):
    scope = "login"


class OTPThrottle(_IPThrottle):
    scope = "otp"


class AdminThrottle(_IPThrottle):
    scope = "admin"
