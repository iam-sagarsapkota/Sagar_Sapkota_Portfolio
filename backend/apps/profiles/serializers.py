from rest_framework import serializers

from apps.core.fields import CleanImageField, CleanPDFField, HttpsURLField

from .models import Profile, SocialLink


def _validate_taglines(value):
    if not isinstance(value, list) or len(value) > 12:
        raise serializers.ValidationError("Provide up to 12 short phrases.")
    for item in value:
        if not isinstance(item, str) or not 0 < len(item) <= 60:
            raise serializers.ValidationError("Each phrase must be 1–60 characters.")
    return value


class PublicProfileSerializer(serializers.ModelSerializer):
    avatar = CleanImageField(read_only=True)
    resume_pdf = CleanPDFField(read_only=True)
    phone = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            "full_name",
            "headline",
            "short_bio",
            "long_bio",
            "public_email",
            "phone",
            "location",
            "years_of_experience",
            "avatar",
            "resume_pdf",
            "available_for_work",
            "hero_tagline_list",
        ]

    def get_phone(self, obj):
        return obj.phone if obj.show_phone else None


class AdminProfileSerializer(serializers.ModelSerializer):
    avatar = CleanImageField(required=False, allow_null=True)
    resume_pdf = CleanPDFField(required=False, allow_null=True)
    hero_tagline_list = serializers.JSONField(required=False, validators=[_validate_taglines])

    class Meta:
        model = Profile
        fields = [
            "full_name",
            "headline",
            "short_bio",
            "long_bio",
            "public_email",
            "phone",
            "show_phone",
            "location",
            "years_of_experience",
            "avatar",
            "resume_pdf",
            "available_for_work",
            "hero_tagline_list",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]


class PublicSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = ["platform", "url", "icon_slug"]


class AdminSocialLinkSerializer(serializers.ModelSerializer):
    url = serializers.CharField(max_length=300)

    class Meta:
        model = SocialLink
        fields = ["id", "platform", "url", "icon_slug", "order", "is_published"]

    def validate_url(self, value):
        # https links, or mailto: for an email icon.
        if value.lower().startswith("mailto:"):
            return value
        return HttpsURLField().to_internal_value(value)
