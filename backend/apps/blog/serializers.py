from rest_framework import serializers

from apps.core.fields import CleanImageField
from apps.projects.serializers import TagSerializer

from .models import BlogPost


class PublicBlogListSerializer(serializers.ModelSerializer):
    cover = CleanImageField(read_only=True)
    tags = TagSerializer(many=True, read_only=True)

    class Meta:
        model = BlogPost
        fields = ["id", "title", "slug", "excerpt", "cover", "tags", "published_at"]


class PublicBlogDetailSerializer(PublicBlogListSerializer):
    class Meta(PublicBlogListSerializer.Meta):
        fields = PublicBlogListSerializer.Meta.fields + ["content"]


class AdminBlogPostSerializer(serializers.ModelSerializer):
    cover = CleanImageField(required=False, allow_null=True)

    class Meta:
        model = BlogPost
        fields = [
            "id",
            "title",
            "slug",
            "excerpt",
            "content",
            "cover",
            "tags",
            "published_at",
            "is_published",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]
