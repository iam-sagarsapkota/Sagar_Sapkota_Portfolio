from django.conf import settings
from django.core.checks import Error, Tags, register


@register(Tags.security, deploy=True)
def production_safety(app_configs, **kwargs):
    errors = []
    if settings.IS_PRODUCTION and settings.DEBUG:
        errors.append(Error("DEBUG must be False in production.", id="core.E001"))
    if settings.IS_PRODUCTION and settings.DJANGO_ADMIN_URL.strip("/") in {"admin", ""}:
        errors.append(Error("DJANGO_ADMIN_URL must be a non-guessable path in production.", id="core.E002"))
    return errors
