from unittest import mock

import pytest
from django.core import mail

from apps.contact.models import ContactMessage
from apps.core.models import SiteSettings

pytestmark = pytest.mark.django_db
URL = "/api/v1/public/contact/"
VALID = {
    "name": "Visitor",
    "email": "visitor@example.com",
    "subject": "Hello",
    "message": "I would like to work with you.",
    "turnstile_token": "tok",
}


@pytest.fixture
def turnstile_ok():
    with mock.patch("apps.contact.views.verify_turnstile", return_value=True) as m:
        yield m


def test_contact_success_stores_hashed_ip_and_emails(api, turnstile_ok):
    s = SiteSettings.load()
    s.contact_recipient_email = "owner@example.com"
    s.save()
    resp = api.post(URL, VALID, format="json", REMOTE_ADDR="203.0.113.9")
    assert resp.status_code == 201
    msg = ContactMessage.objects.get()
    assert msg.ip_hash and "203.0.113.9" not in msg.ip_hash and len(msg.ip_hash) == 64
    assert len(mail.outbox) == 1 and mail.outbox[0].to == ["owner@example.com"]


def test_turnstile_failure(api):
    with mock.patch("apps.contact.views.verify_turnstile", return_value=False):
        resp = api.post(URL, VALID, format="json")
    assert resp.status_code == 400
    assert resp.json()["error"]["code"] == "captcha_failed"
    assert not ContactMessage.objects.exists()


def test_honeypot_silently_discards(api, turnstile_ok):
    resp = api.post(URL, {**VALID, "website": "http://spam.example"}, format="json")
    assert resp.status_code == 201
    assert not ContactMessage.objects.exists()
    turnstile_ok.assert_not_called()


def test_validation(api, turnstile_ok):
    assert api.post(URL, {**VALID, "email": "nope"}, format="json").status_code == 400
    assert api.post(URL, {**VALID, "message": "short"}, format="json").status_code == 400
    assert api.post(URL, {**VALID, "subject": "a\r\nBcc: x@y.z"}, format="json").status_code == 400
    assert api.post(URL, {**VALID, "name": "<script>"}, format="json").status_code == 400
    assert api.post(URL, {**VALID, "message": "x" * 5001}, format="json").status_code == 400


def test_disabled_form(api, turnstile_ok):
    s = SiteSettings.load()
    s.contact_form_enabled = False
    s.save()
    assert api.post(URL, VALID, format="json").status_code == 503


def test_throttled_after_five_per_hour(api, turnstile_ok):
    codes = [api.post(URL, VALID, format="json").status_code for _ in range(6)]
    assert codes[:5] == [201] * 5
    assert codes[5] == 429


def test_turnstile_client_verifies_server_side(settings):
    from apps.core.turnstile import verify_turnstile

    fake = mock.MagicMock()
    fake.__enter__.return_value.read.return_value = b'{"success": true}'
    with mock.patch("urllib.request.urlopen", return_value=fake) as urlopen:
        assert verify_turnstile("token", "1.2.3.4") is True
        sent = urlopen.call_args[0][0]
        assert sent.full_url == settings.TURNSTILE_VERIFY_URL
        assert b"secret=test-turnstile-secret" in sent.data
    with mock.patch("urllib.request.urlopen", side_effect=OSError):
        assert verify_turnstile("token") is False
    assert verify_turnstile("") is False


def test_purge_old_messages():
    from django.core.management import call_command
    from django.utils import timezone

    from .factories import ContactMessageFactory

    old = ContactMessageFactory()
    ContactMessage.objects.filter(pk=old.pk).update(created_at=timezone.now() - timezone.timedelta(days=400))
    ContactMessageFactory()
    call_command("purge_old_messages")
    assert ContactMessage.objects.count() == 1
