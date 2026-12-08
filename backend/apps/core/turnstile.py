"""Server-side verification of Cloudflare Turnstile tokens."""

import json
import logging
import urllib.parse
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)


def verify_turnstile(token: str, remote_ip: str = "") -> bool:
    if not token or len(token) > 2048:
        return False
    data = {"secret": settings.TURNSTILE_SECRET_KEY, "response": token}
    if remote_ip:
        data["remoteip"] = remote_ip
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(  # noqa: S310  # nosec B310
        settings.TURNSTILE_VERIFY_URL, data=body, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:  # noqa: S310  # nosec B310 - fixed https URL
            result = json.loads(resp.read())
    except OSError, ValueError:
        logger.warning("turnstile verification unavailable", extra={"event": "turnstile_error"})
        return False
    return bool(result.get("success"))
