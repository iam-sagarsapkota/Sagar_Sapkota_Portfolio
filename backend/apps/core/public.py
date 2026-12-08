"""Shared plumbing for the public (anonymous, read-only) API."""

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .cache import cached_public
from .throttles import PublicReadThrottle


class PublicAPIView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []  # no session needed → no CSRF, cacheable
    throttle_classes = [PublicReadThrottle]
    cache_key = ""

    def build(self, request, **kwargs):  # pragma: no cover - abstract
        raise NotImplementedError

    def get(self, request, **kwargs):
        key = f"{self.cache_key}:{request.get_full_path()}"
        sentinel = {"__missing__": True}

        def produce():
            data = self.build(request, **kwargs)
            return sentinel if data is None else data

        data = cached_public(key, produce)
        if data == sentinel:
            return Response({"error": {"code": "not_found", "message": "Not found."}}, status=404)
        response = Response(data)
        # Browser: 60 s. Cloudflare edge: 5 min (dashboard saves bump the Redis version).
        response["Cache-Control"] = "public, max-age=60, s-maxage=300"
        return response
