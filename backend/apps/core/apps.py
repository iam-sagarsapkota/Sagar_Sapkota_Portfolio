from django.apps import AppConfig
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


class CoreConfig(AppConfig):
    name = "apps.core"
    label = "core"

    def ready(self) -> None:
        # Refuse to boot if production is ever started with DEBUG on (rule R2).
        if settings.IS_PRODUCTION and settings.DEBUG:
            raise ImproperlyConfigured("Refusing to start: DEBUG is True in production.")

        from . import checks  # noqa: F401  (registers system checks)

        if settings.ADMIN_REQUIRE_OTP:
            from django.contrib import admin
            from django_otp.admin import OTPAdminSite

            admin.site.__class__ = OTPAdminSite
