from rest_framework import serializers

from .fields import CleanImageField
from .models import AuditLog, SiteSettings


class PublicSiteSettingsSerializer(serializers.ModelSerializer):
    og_image = CleanImageField(read_only=True)
    favicon = CleanImageField(read_only=True)

    class Meta:
        model = SiteSettings
        # Explicit allow-list: contact_recipient_email is never public.
        fields = [
            "site_title",
            "meta_description",
            "og_image",
            "favicon",
            "primary_color",
            "accent_color",
            "maintenance_mode",
            "analytics_enabled",
            "contact_form_enabled",
        ]


class AdminSiteSettingsSerializer(serializers.ModelSerializer):
    og_image = CleanImageField(required=False, allow_null=True)
    favicon = CleanImageField(required=False, allow_null=True)

    class Meta:
        model = SiteSettings
        fields = PublicSiteSettingsSerializer.Meta.fields + ["contact_recipient_email", "updated_at"]
        read_only_fields = ["updated_at"]


class AuditLogSerializer(serializers.ModelSerializer):
    actor = serializers.CharField(source="actor.username", default=None, read_only=True)

    class Meta:
        model = AuditLog
        fields = ["id", "actor", "action", "model", "object_id", "changes", "timestamp"]
        read_only_fields = fields
