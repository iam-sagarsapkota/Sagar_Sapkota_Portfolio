import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.profiles.models import Profile

from .conftest import make_image

pytestmark = pytest.mark.django_db
URL = "/api/v1/admin-api/profile/"


def test_valid_image_reencoded_and_exif_stripped(admin_client):
    img = make_image(fmt="JPEG", name="me.jpg", exif=True)
    resp = admin_client.patch(URL, {"avatar": img}, format="multipart")
    assert resp.status_code == 200, resp.json()
    stored = Profile.load().avatar
    assert stored.name.endswith(".webp")
    assert "me" not in stored.name  # random file name
    with stored.open("rb") as fh, Image.open(fh) as out:
        assert out.format == "WEBP"
        assert not out.getexif()


def test_svg_rejected(admin_client):
    svg = SimpleUploadedFile("x.svg", b"<svg onload='alert(1)'></svg>", content_type="image/svg+xml")
    assert admin_client.patch(URL, {"avatar": svg}, format="multipart").status_code == 400


def test_fake_extension_rejected(admin_client):
    fake = SimpleUploadedFile("evil.png", b"<?php system($_GET['c']); ?>", content_type="image/png")
    assert admin_client.patch(URL, {"avatar": fake}, format="multipart").status_code == 400


def test_oversized_image_rejected(admin_client, settings):
    settings.MAX_IMAGE_UPLOAD_BYTES = 1000
    big = make_image(size=(400, 400), name="big.png")
    assert admin_client.patch(URL, {"avatar": big}, format="multipart").status_code == 400


def test_pdf_only_for_resume(admin_client):
    pdf = SimpleUploadedFile("cv.pdf", b"%PDF-1.7\n%fake but valid header", content_type="application/pdf")
    assert admin_client.patch(URL, {"resume_pdf": pdf}, format="multipart").status_code == 200
    assert Profile.load().resume_pdf.name.endswith(".pdf")

    not_pdf = SimpleUploadedFile("cv.pdf", b"MZ\x90\x00 an exe", content_type="application/pdf")
    assert admin_client.patch(URL, {"resume_pdf": not_pdf}, format="multipart").status_code == 400

    pdf_as_avatar = SimpleUploadedFile("cv.pdf", b"%PDF-1.7", content_type="application/pdf")
    assert admin_client.patch(URL, {"avatar": pdf_as_avatar}, format="multipart").status_code == 400


def test_clear_image(admin_client):
    admin_client.patch(URL, {"avatar": make_image()}, format="multipart")
    assert Profile.load().avatar
    resp = admin_client.patch(URL, {"avatar": None}, format="json")
    assert resp.status_code == 200
    assert not Profile.load().avatar


def test_decompression_bomb_rejected(admin_client, settings):
    settings.MAX_IMAGE_PIXELS = 100
    buf = io.BytesIO()
    Image.new("RGB", (100, 100)).save(buf, format="PNG")
    buf.name = "bomb.png"
    buf.seek(0)
    assert admin_client.patch(URL, {"avatar": buf}, format="multipart").status_code == 400
