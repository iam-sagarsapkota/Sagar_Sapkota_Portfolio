"""Production settings. Imported with DJANGO_SETTINGS_MODULE=config.settings.prod."""

from django.core.exceptions import ImproperlyConfigured
from django.utils.csp import CSP

from .base import *  # noqa: F401,F403
from .base import SECURE_CSP, SPECTACULAR_SETTINGS, env

DEBUG = False  # Hard-coded. Never read from env in production (rule R2).
IS_PRODUCTION = True

SECRET_KEY = env("DJANGO_SECRET_KEY")  # 50+ random chars; required
if len(SECRET_KEY) < 50 or SECRET_KEY.startswith("change-me"):
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be a random value of 50+ characters.")

# The dashboard lives on its own subdomain; its endpoints 404 on the public hosts.
DASHBOARD_HOST = "logindash.sagarsapkota.work"
ALLOWED_HOSTS = ["sagarsapkota.work", "www.sagarsapkota.work", DASHBOARD_HOST]
CSRF_TRUSTED_ORIGINS = [f"https://{h}" for h in ALLOWED_HOSTS]

# HTTPS (TLS terminates at Cloudflare; trust its forwarded proto header only)
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=3600)  # raise to 63072000 after testing
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# Cookies
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Strict"
SESSION_COOKIE_AGE = 60 * 60 * 4
SESSION_COOKIE_NAME = "__Host-sid"
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_SAMESITE = "Strict"
CSRF_COOKIE_NAME = "__Host-csrftoken"

# Real client IP: requests reach nginx only via the Cloudflare Tunnel.
CLIENT_IP_META_KEY = "HTTP_CF_CONNECTING_IP"
AXES_IPWARE_META_PRECEDENCE_ORDER = ["HTTP_CF_CONNECTING_IP", "REMOTE_ADDR"]

for _required in ("IP_HASH_SALT", "TURNSTILE_SECRET_KEY", "TURNSTILE_SITE_KEY", "EMAIL_HOST"):
    if not env(_required, default=""):
        raise ImproperlyConfigured(f"{_required} must be set in production.")

# The OpenAPI docs are not served in production, so skip their schema lint.
SPECTACULAR_SETTINGS = {**SPECTACULAR_SETTINGS, "ENABLE_DJANGO_DEPLOY_CHECK": False}

SECURE_CSP = {
    **SECURE_CSP,
    "img-src": [CSP.SELF, "data:", "https://media.sagarsapkota.work"],
}

if SENTRY_DSN := env("SENTRY_DSN", default=""):
    import sentry_sdk

    sentry_sdk.init(dsn=SENTRY_DSN, send_default_pii=False, traces_sample_rate=0.05)
