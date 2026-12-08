"""Settings for pytest (CI and local)."""

from .base import *  # noqa: F401,F403
from .base import env

DEBUG = False
SECRET_KEY = "test-only-secret-key-not-for-production-0123456789abcdefghijklmnopqrstuvwxyz"
ALLOWED_HOSTS = ["testserver", "localhost"]
IP_HASH_SALT = "test-salt"
TURNSTILE_SECRET_KEY = "test-turnstile-secret"
TURNSTILE_SITE_KEY = "test-turnstile-site"

DATABASES = {
    # Never the app DATABASE_URL from .env; CI sets TEST_DATABASE_URL to Postgres.
    "default": env.db("TEST_DATABASE_URL", default="sqlite:///:memory:"),
}
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
SESSION_ENGINE = "django.contrib.sessions.backends.db"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]  # fast tests only
MAILERS = {"default": {"BACKEND": "django.core.mail.backends.locmem.EmailBackend"}}
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}
LOGGING = {"version": 1, "disable_existing_loggers": False}
