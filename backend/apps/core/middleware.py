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
