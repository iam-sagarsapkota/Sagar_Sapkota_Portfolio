"""Client IP helpers. Raw IPs are never stored — only salted HMACs."""

import hashlib
import hmac
import ipaddress

from django.conf import settings


def get_client_ip(request) -> str:
    raw = request.META.get(settings.CLIENT_IP_META_KEY) or request.META.get("REMOTE_ADDR", "")
    raw = raw.split(",")[0].strip()
    try:
        return str(ipaddress.ip_address(raw))
    except ValueError:
        return ""


def hash_ip(ip: str) -> str:
    if not ip:
        return ""
    salt = settings.IP_HASH_SALT.encode()
    return hmac.new(salt, ip.encode(), hashlib.sha256).hexdigest()


def request_ip_hash(request) -> str:
    return hash_ip(get_client_ip(request))
