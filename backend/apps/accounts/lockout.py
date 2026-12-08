from django.http import JsonResponse


def lockout_response(request, credentials, *args, **kwargs):
    """django-axes lockout → JSON 429 the SPA can show."""
    return JsonResponse(
        {"error": {"code": "locked_out", "message": "Too many failed attempts. Try again in 30 minutes."}},
        status=429,
    )
