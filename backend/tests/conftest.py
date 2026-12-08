import io

import pytest
from django.core.cache import cache
from django_otp import DEVICE_ID_SESSION_KEY
from django_otp.plugins.otp_totp.models import TOTPDevice
from PIL import Image
from rest_framework.test import APIClient

from .factories import UserFactory

PASSWORD = "correct-horse-battery-staple"


@pytest.fixture(autouse=True)
def _clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def staff_user(db):
    return UserFactory(is_staff=True, is_superuser=True)


@pytest.fixture
def totp_device(staff_user):
    return TOTPDevice.objects.create(user=staff_user, name="phone", confirmed=True)


@pytest.fixture
def password_only_client(staff_user):
    """Logged in with a password but WITHOUT the 2FA step."""
    client = APIClient()
    client.force_login(staff_user)
    return client


@pytest.fixture
def admin_client(staff_user, totp_device):
    """Fully authenticated: staff + verified TOTP device."""
    client = APIClient()
    client.force_login(staff_user)
    session = client.session
    session[DEVICE_ID_SESSION_KEY] = totp_device.persistent_id
    session.save()
    return client


@pytest.fixture
def non_staff_client(db):
    user = UserFactory(is_staff=False)
    client = APIClient()
    client.force_login(user)
    return client


def make_image(fmt="PNG", size=(32, 32), name="pic.png", exif=False) -> io.BytesIO:
    buf = io.BytesIO()
    img = Image.new("RGB", size, (200, 30, 90))
    kwargs = {}
    if exif:
        ex = Image.Exif()
        ex[0x010F] = "SecretCameraMaker"  # Make
        kwargs["exif"] = ex
    img.save(buf, format=fmt, **kwargs)
    buf.name = name
    buf.seek(0)
    return buf
