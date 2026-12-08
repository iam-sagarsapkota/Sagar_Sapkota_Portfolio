"""Upload pipeline: allow-list, content sniffing, re-encoding, random names.

Images are opened with Pillow (which checks the real content, not the
extension), re-encoded to WebP or PNG, and written without any metadata
(EXIF, GPS, ICC comments). SVG is never accepted. PDFs are accepted only for
the résumé field and must start with the %PDF- magic bytes.
"""

import io
import os
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF", "AVIF"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}


def _random_name(folder: str, ext: str) -> str:
    return f"{folder}/{uuid.uuid4().hex}{ext}"


def image_upload_to(instance, filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower() or ".webp"
    return _random_name(f"images/{instance._meta.model_name}", ext)


def document_upload_to(instance, filename: str) -> str:
    return _random_name("documents", ".pdf")


def process_image(upload) -> ContentFile:
    """Validate an uploaded image and return a clean, re-encoded copy."""
    name = getattr(upload, "name", "") or ""
    ext = os.path.splitext(name)[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError("Unsupported file type. Use JPG, PNG, WebP, GIF or AVIF.")
    if upload.size > settings.MAX_IMAGE_UPLOAD_BYTES:
        raise ValidationError("Image is too large (max 5 MB).")

    Image.MAX_IMAGE_PIXELS = settings.MAX_IMAGE_PIXELS
    try:
        upload.seek(0)
        with Image.open(upload) as probe:
            probe.verify()  # structural check
        upload.seek(0)
        image = Image.open(upload)
        image.load()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError) as exc:
        raise ValidationError("The file is not a valid image.") from exc

    if image.format not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError("Unsupported image format.")

    image = ImageOps.exif_transpose(image)  # keep orientation, then drop EXIF
    has_alpha = image.mode in ("RGBA", "LA", "P")
    image = image.convert("RGBA" if has_alpha else "RGB")
    # Copying pixel data into a fresh image guarantees no metadata survives.
    clean = Image.new(image.mode, image.size)
    clean.paste(image)

    buffer = io.BytesIO()
    clean.save(buffer, format="WEBP", quality=85, method=6)
    return ContentFile(buffer.getvalue(), name=f"{uuid.uuid4().hex}.webp")


def process_pdf(upload) -> ContentFile:
    name = getattr(upload, "name", "") or ""
    if os.path.splitext(name)[1].lower() != ".pdf":
        raise ValidationError("Only PDF files are allowed.")
    if upload.size > settings.MAX_PDF_UPLOAD_BYTES:
        raise ValidationError("PDF is too large (max 5 MB).")
    upload.seek(0)
    data = upload.read()
    if not data.startswith(b"%PDF-"):
        raise ValidationError("The file is not a valid PDF.")
    return ContentFile(data, name=f"{uuid.uuid4().hex}.pdf")
