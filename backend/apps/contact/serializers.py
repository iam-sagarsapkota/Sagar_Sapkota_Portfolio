from rest_framework import serializers

from .models import ContactMessage


class ContactSubmissionSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    subject = serializers.CharField(max_length=160, required=False, allow_blank=True)
    message = serializers.CharField(min_length=10, max_length=5000)
    # Honeypot: real users never see or fill this field.
    website = serializers.CharField(required=False, allow_blank=True, max_length=200)
    turnstile_token = serializers.CharField(max_length=2048)

    def validate_name(self, value):
        if any(c in value for c in "\r\n<>"):
            raise serializers.ValidationError("Invalid characters.")
        return value

    def validate_subject(self, value):
        if any(c in value for c in "\r\n"):  # header-injection guard
            raise serializers.ValidationError("Invalid characters.")
        return value


class AdminContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "subject", "message", "is_read", "is_spam", "created_at"]
        read_only_fields = ["id", "name", "email", "subject", "message", "created_at"]
