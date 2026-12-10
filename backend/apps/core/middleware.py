from django.conf import settings
from django.http import JsonResponse


class HealthCheckMiddleware:
    """Answers /health/ before host validation and the HTTPS redirect, so the
    container health check (Host: 127.0.0.1, plain HTTP) works under strict
    production settings. Liveness only: reveals nothing."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == "/health/" and request.method == "GET":
            return JsonResponse({"status": "ok"}, headers={"Cache-Control": "no-store"})
        return self.get_response(request)


class PermissionsPolicyMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response.setdefault("Permissions-Policy", settings.PERMISSIONS_POLICY)
        return response


class DashboardHostMiddleware:
    """When DASHBOARD_HOST is set, the dashboard's endpoints (sign-in, 2FA,
    admin API, Django admin) answer only on that host and are a plain 404
    everywhere else, so the public site reveals nothing about them. The CSRF
    cookie endpoint stays public: the contact form needs it."""

    PUBLIC_AUTH_PATHS = ("/api/v1/auth/csrf/",)

    def __init__(self, get_response):
        self.get_response = get_response
        self.prefixes = ("/api/v1/admin-api/", "/api/v1/auth/", "/" + settings.DJANGO_ADMIN_URL)

    def __call__(self, request):
        host = settings.DASHBOARD_HOST
        if (
            host
            and request.path.startswith(self.prefixes)
            and request.path not in self.PUBLIC_AUTH_PATHS
            and request.get_host() != host
        ):
            return JsonResponse({"detail": "Not found."}, status=404)
        return self.get_response(request)
