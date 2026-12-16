import pytest
from django.contrib.sessions.models import Session
from django_otp.oath import totp

from apps.accounts.models import UserSession
from apps.core.models import AuditLog

from .conftest import PASSWORD

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def _no_otp_delay(settings):
    # django-otp delays retries after a wrong code; tests submit codes back-to-back.
    settings.OTP_TOTP_THROTTLE_FACTOR = 0


def _code(device):
    return f"{totp(device.bin_key, step=device.step, t0=device.t0, digits=device.digits):06d}"


def test_full_login_flow(api, staff_user, totp_device):
    assert api.get("/api/v1/auth/csrf/").cookies.get("csrftoken")

    resp = api.post("/api/v1/auth/login/", {"email": staff_user.email, "password": PASSWORD}, format="json")
    assert resp.status_code == 200
    assert resp.json()["otp_required"] is True and resp.json()["has_device"] is True
    assert resp.json()["otp_verified"] is False
    # Password alone does not open the admin API.
    assert api.get("/api/v1/admin-api/overview/").status_code == 403

    bad = api.post("/api/v1/auth/2fa/verify/", {"token": "000000"}, format="json")
    assert bad.status_code == 400

    ok = api.post("/api/v1/auth/2fa/verify/", {"token": _code(totp_device)}, format="json")
    assert ok.status_code == 200 and ok.json()["otp_verified"] is True
    assert api.get("/api/v1/admin-api/overview/").status_code == 200
    assert api.get("/api/v1/auth/me/").json()["otp_verified"] is True
    assert UserSession.objects.filter(user=staff_user).count() == 1

    api.post("/api/v1/auth/logout/")
    assert api.get("/api/v1/admin-api/overview/").status_code == 403
    assert AuditLog.objects.filter(action="otp_verified").exists()


def test_otp_endpoint_needs_password_step(api):
    assert api.post("/api/v1/auth/2fa/verify/", {"token": "123456"}, format="json").status_code == 403


def test_bad_password_generic_message(api, staff_user):
    resp = api.post("/api/v1/auth/login/", {"email": staff_user.email, "password": "wrong"}, format="json")
    nouser = api.post("/api/v1/auth/login/", {"email": "ghost@example.com", "password": "wrong"}, format="json")
    assert resp.status_code == nouser.status_code == 400
    assert resp.json() == nouser.json()


def test_username_no_longer_signs_in(api, staff_user):
    resp = api.post("/api/v1/auth/login/", {"username": staff_user.username, "password": PASSWORD}, format="json")
    assert resp.status_code == 400
    assert api.get("/api/v1/auth/me/").json()["authenticated"] is False


def test_email_is_case_insensitive(api, staff_user):
    resp = api.post("/api/v1/auth/login/", {"email": staff_user.email.upper(), "password": PASSWORD}, format="json")
    assert resp.status_code == 200


def test_shared_email_cannot_sign_in(api, staff_user):
    from .factories import UserFactory

    UserFactory(is_staff=True, email=staff_user.email)
    resp = api.post("/api/v1/auth/login/", {"email": staff_user.email, "password": PASSWORD}, format="json")
    assert resp.status_code == 400


def test_non_staff_cannot_login(api):
    from .factories import UserFactory

    user = UserFactory(is_staff=False)
    resp = api.post("/api/v1/auth/login/", {"email": user.email, "password": PASSWORD}, format="json")
    assert resp.status_code == 400


def test_axes_lockout_after_five_failures(api, staff_user, settings):
    for _ in range(5):
        api.post("/api/v1/auth/login/", {"email": staff_user.email, "password": "nope"}, format="json")
    resp = api.post("/api/v1/auth/login/", {"email": staff_user.email, "password": PASSWORD}, format="json")
    assert resp.status_code == 429
    assert resp.json()["error"]["code"] == "locked_out"


def test_change_password_logs_out_everywhere(admin_client, staff_user):
    weak = admin_client.post(
        "/api/v1/auth/password/", {"current_password": PASSWORD, "new_password": "short"}, format="json"
    )
    assert weak.status_code == 400
    wrong = admin_client.post(
        "/api/v1/auth/password/",
        {"current_password": "bad", "new_password": "a-much-longer-passphrase-2026"},
        format="json",
    )
    assert wrong.status_code == 400
    resp = admin_client.post(
        "/api/v1/auth/password/",
        {"current_password": PASSWORD, "new_password": "a-much-longer-passphrase-2026"},
        format="json",
    )
    assert resp.status_code == 200
    assert UserSession.objects.filter(user=staff_user).count() == 0
    assert admin_client.get("/api/v1/admin-api/overview/").status_code == 403


def test_sessions_list_and_revoke(admin_client, staff_user):
    from rest_framework.test import APIClient

    other = APIClient()
    other.force_login(staff_user)
    sessions = admin_client.get("/api/v1/auth/sessions/").json()
    assert len(sessions) == 2
    target = next(s for s in sessions if not s["is_current"])
    assert admin_client.delete(f"/api/v1/auth/sessions/{target['id']}/").status_code == 204
    assert UserSession.objects.filter(user=staff_user).count() == 1
    # The revoked client is now anonymous.
    assert other.get("/api/v1/auth/me/").json()["authenticated"] is False
    assert Session.objects.count() == 1
    assert admin_client.delete("/api/v1/auth/sessions/9999/").status_code == 404


def test_device_management(admin_client, totp_device):
    from django_otp.plugins.otp_totp.models import TOTPDevice

    started = admin_client.post("/api/v1/auth/devices/", {"name": "Backup"}, format="json")
    assert started.status_code == 201 and started.json()["config_url"].startswith("otpauth://")
    assert started.json()["qr_png"].startswith("data:image/png;base64,")
    new = TOTPDevice.objects.get(pk=started.json()["id"])
    assert (
        admin_client.post(f"/api/v1/auth/devices/{new.pk}/confirm/", {"token": "000000"}, format="json").status_code
        == 400
    )
    ok = admin_client.post(f"/api/v1/auth/devices/{new.pk}/confirm/", {"token": _code(new)}, format="json")
    assert ok.status_code == 200
    assert len(admin_client.get("/api/v1/auth/devices/").json()) == 2

    assert admin_client.delete(f"/api/v1/auth/devices/{new.pk}/").status_code == 204
    last = admin_client.delete(f"/api/v1/auth/devices/{totp_device.pk}/")
    assert last.status_code == 400 and last.json()["error"]["code"] == "last_device"
    assert admin_client.delete("/api/v1/auth/devices/999/").status_code == 404
