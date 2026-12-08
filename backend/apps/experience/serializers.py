from rest_framework import serializers

from apps.core.fields import CleanImageField, HttpsURLField
from apps.skills.serializers import PublicSkillSerializer

from .models import Certification, Education, Experience


def _validate_achievements(value):
    if not isinstance(value, list) or len(value) > 20:
        raise serializers.ValidationError("Provide up to 20 achievements.")
    if any(not isinstance(v, str) or len(v) > 300 for v in value):
        raise serializers.ValidationError("Each achievement must be text up to 300 characters.")
    return value


class _DatesMixin:
    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": "End date must be after start date."})
        return attrs


class PublicExperienceSerializer(serializers.ModelSerializer):
    technologies = serializers.SerializerMethodField()
    company_logo = CleanImageField(read_only=True)

    class Meta:
        model = Experience
        fields = [
            "id",
            "company",
            "role",
            "location",
            "start_date",
            "end_date",
            "description",
            "achievements",
            "technologies",
            "company_logo",
        ]

    def get_technologies(self, obj):
        return PublicSkillSerializer([t for t in obj.technologies.all() if t.is_published], many=True).data


class PublicEducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Education
        fields = ["id", "institution", "degree", "field", "start_date", "end_date", "description"]


class PublicCertificationSerializer(serializers.ModelSerializer):
    badge_image = CleanImageField(read_only=True)

    class Meta:
        model = Certification
        fields = ["id", "name", "issuer", "issue_date", "credential_url", "badge_image"]


class AdminExperienceSerializer(_DatesMixin, serializers.ModelSerializer):
    company_logo = CleanImageField(required=False, allow_null=True)
    achievements = serializers.JSONField(required=False, validators=[_validate_achievements])

    class Meta:
        model = Experience
        fields = PublicExperienceSerializer.Meta.fields + ["order", "is_published"]


class AdminEducationSerializer(_DatesMixin, serializers.ModelSerializer):
    class Meta:
        model = Education
        fields = PublicEducationSerializer.Meta.fields + ["order", "is_published"]


class AdminCertificationSerializer(serializers.ModelSerializer):
    badge_image = CleanImageField(required=False, allow_null=True)
    credential_url = HttpsURLField(required=False, allow_blank=True, max_length=300)

    class Meta:
        model = Certification
        fields = PublicCertificationSerializer.Meta.fields + ["order", "is_published"]
