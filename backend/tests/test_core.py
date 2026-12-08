import importlib
import os
from unittest import mock

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.core.management import call_command

from apps.core.ip import get_client_ip, hash_ip
from apps.core.sanitize import sanitize_html
from apps.profiles.models import Profile
from apps.skills.models import SkillCategory


def test_sanitize_html():
    dirty = '<p onclick="x">Hi <a href="javascript:alert(1)">l</a><img src=x onerror=y><script>z</script></p>'
    clean = sanitize_html(dirty)
    assert "onclick" not in clean and "javascript" not in clean and "<script" not in clean and "<img" not in clean
    assert '<a href="https://x.example" rel="noopener noreferrer nofollow">' in sanitize_html(
        '<a href="https://x.example">x</a>'
    )


def test_ip_hashing(rf, settings):
    req = rf.get("/", REMOTE_ADDR="198.51.100.7")
    assert get_client_ip(req) == "198.51.100.7"
    assert hash_ip("198.51.100.7") != hash_ip("198.51.100.8")
    assert hash_ip("") == ""
    settings.CLIENT_IP_META_KEY = "HTTP_CF_CONNECTING_IP"
    req = rf.get("/", REMOTE_ADDR="10.0.0.2", HTTP_CF_CONNECTING_IP="203.0.113.5")
    assert get_client_ip(req) == "203.0.113.5"
    assert get_client_ip(rf.get("/", HTTP_CF_CONNECTING_IP="not-an-ip", REMOTE_ADDR="")) == ""


@pytest.mark.django_db
def test_seed_profile_never_overwrites(settings):
    settings.SEED_FULL_NAME = "Sagar Sapkota"
    settings.SEED_PUBLIC_EMAIL = "seed@example.com"
    settings.SEED_TITLE = "Full Stack Software Developer"
    settings.SEED_YEARS_EXPERIENCE = 8
    call_command("seed_profile")
    p = Profile.load()
    assert p.full_name == "Sagar Sapkota" and p.years_of_experience == 8
    assert SkillCategory.objects.count() == 5

    p.public_email = "edited@example.com"
    p.save()
    call_command("seed_profile")
    assert Profile.load().public_email == "edited@example.com"


PROD_ENV = {
    "DJANGO_SECRET_KEY": "x" * 60,
    "IP_HASH_SALT": "salt",
    "TURNSTILE_SECRET_KEY": "s",
    "TURNSTILE_SITE_KEY": "k",
    "DJANGO_ADMIN_URL": "hidden-admin-path/",
    "EMAIL_HOST": "smtp.example.com",
}


def _load_prod(env):
    import sys

    with mock.patch.dict(os.environ, env, clear=False):
        if "config.settings.prod" in sys.modules:
            return importlib.reload(sys.modules["config.settings.prod"])
        return importlib.import_module("config.settings.prod")


def test_prod_settings_hardcode_debug_false():
    prod = _load_prod(PROD_ENV | {"DEBUG": "True", "DJANGO_DEBUG": "True"})
    assert prod.DEBUG is False
    assert prod.SESSION_COOKIE_SECURE and prod.CSRF_COOKIE_SECURE
    assert prod.SESSION_COOKIE_NAME == "__Host-sid"
    assert prod.SECURE_SSL_REDIRECT is True
    assert prod.PASSWORD_HASHERS[0].endswith("Argon2PasswordHasher")


def test_prod_rejects_weak_secret():
    with pytest.raises(ImproperlyConfigured):
        _load_prod(PROD_ENV | {"DJANGO_SECRET_KEY": "change-me"})


def test_prod_requires_salt():
    with pytest.raises(ImproperlyConfigured):
        _load_prod(PROD_ENV | {"IP_HASH_SALT": ""})


def test_refuses_to_boot_with_debug_in_production(settings):
    from django.apps import apps

    settings.IS_PRODUCTION = True
    settings.DEBUG = True
    with pytest.raises(ImproperlyConfigured):
        apps.get_app_config("core").ready()


def test_deploy_check_flags_debug_and_admin_url(settings):
    from apps.core.checks import production_safety

    settings.IS_PRODUCTION = True
    settings.DEBUG = True
    settings.DJANGO_ADMIN_URL = "admin/"
    ids = {e.id for e in production_safety(None)}
    assert ids == {"core.E001", "core.E002"}


def test_json_log_formatter_drops_unknown_extras():
    import json
    import logging

    from apps.core.logging import JsonFormatter

    record = logging.LogRecord("t", logging.INFO, __file__, 1, "hello", None, None)
    record.password = "hunter2"
    record.event = "login"
    out = json.loads(JsonFormatter().format(record))
    assert out["event"] == "login" and "password" not in out
