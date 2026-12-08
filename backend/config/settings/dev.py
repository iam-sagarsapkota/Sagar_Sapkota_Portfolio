"""Local development inside Docker (compose.dev.yml)."""

from .base import *  # noqa: F401,F403
from .base import REST_FRAMEWORK, env

DEBUG = True
SECRET_KEY = env("DJANGO_SECRET_KEY", default="dev-only-insecure-key-do-not-use-in-production")
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "backend", "0.0.0.0"]  # nosec B104 - dev only
CSRF_TRUSTED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

# Cloudflare's documented always-pass Turnstile test keys (dev only).
TURNSTILE_SITE_KEY = env("TURNSTILE_SITE_KEY", default="") or "1x00000000000000000000AA"
TURNSTILE_SECRET_KEY = env("TURNSTILE_SECRET_KEY", default="") or "1x0000000000000000000000000000000AA"
IP_HASH_SALT = env("IP_HASH_SALT", default="") or "dev-only-salt"

MAILERS = {"default": {"BACKEND": "django.core.mail.backends.console.EmailBackend"}}

# Allow the browsable OpenAPI docs only in development.
SPECTACULAR_DOCS_ENABLED = True
REST_FRAMEWORK = {
    **REST_FRAMEWORK,
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
        "rest_framework.renderers.BrowsableAPIRenderer",
    ],
}
