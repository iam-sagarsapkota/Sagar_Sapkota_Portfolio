"""Serializer fields that enforce the upload and URL rules."""

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .uploads import process_image, process_pdf


class HttpsURLField(serializers.URLField):
    """Only https:// URLs (javascript:, data:, http: are rejected)."""

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if value and not value.lower().startswith("https://"):
            raise serializers.ValidationError("Only https:// links are allowed.")
        return value


class _ProcessedFileField(serializers.FileField):
    processor = None

    def to_internal_value(self, data):
        if data in ("", None):
            return ""  # clears the file
        upload = super().to_internal_value(data)
        try:
            return type(self).processor(upload)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages) from exc

    def to_representation(self, value):
        if not value:
            return None
        try:
            return value.url
        except ValueError:
            return None


class CleanImageField(_ProcessedFileField):
    processor = staticmethod(process_image)


class CleanPDFField(_ProcessedFileField):
    processor = staticmethod(process_pdf)
