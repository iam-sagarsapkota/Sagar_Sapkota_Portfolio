from rest_framework import serializers

from apps.core.fields import CleanImageField, HttpsURLField
from apps.skills.serializers import PublicSkillSerializer

from .models import Project, ProjectImage, Tag


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]


class PublicProjectImageSerializer(serializers.ModelSerializer):
    image = CleanImageField(read_only=True)

    class Meta:
        model = ProjectImage
        fields = ["id", "image", "caption", "alt_text"]


class PublicProjectListSerializer(serializers.ModelSerializer):
    cover_image = CleanImageField(read_only=True)
    tech_stack = serializers.SerializerMethodField()
    tags = TagSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = [
            "id",
            "title",
            "slug",
            "summary",
            "cover_image",
            "tech_stack",
            "tags",
            "live_url",
            "repo_url",
            "is_featured",
            "status",
        ]

    def get_tech_stack(self, obj):
        return PublicSkillSerializer([s for s in obj.tech_stack.all() if s.is_published], many=True).data


class PublicProjectDetailSerializer(PublicProjectListSerializer):
    gallery = serializers.SerializerMethodField()

    class Meta(PublicProjectListSerializer.Meta):
        fields = PublicProjectListSerializer.Meta.fields + [
            "description",
            "role",
            "start_date",
            "end_date",
            "gallery",
        ]

    def get_gallery(self, obj):
        images = [i for i in obj.gallery.all() if i.is_published]
        return PublicProjectImageSerializer(images, many=True).data


class AdminProjectSerializer(serializers.ModelSerializer):
    cover_image = CleanImageField(required=False, allow_null=True)
    live_url = HttpsURLField(required=False, allow_blank=True, max_length=300)
    repo_url = HttpsURLField(required=False, allow_blank=True, max_length=300)

    class Meta:
        model = Project
        fields = [
            "id",
            "title",
            "slug",
            "summary",
            "description",
            "cover_image",
            "tech_stack",
            "tags",
            "live_url",
            "repo_url",
            "role",
            "start_date",
            "end_date",
            "is_featured",
            "status",
            "order",
            "is_published",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]


class AdminProjectImageSerializer(serializers.ModelSerializer):
    image = CleanImageField()

    class Meta:
        model = ProjectImage
        fields = ["id", "project", "image", "caption", "alt_text", "order", "is_published"]
