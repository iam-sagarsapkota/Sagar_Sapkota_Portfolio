from rest_framework import serializers

from apps.core.fields import CleanImageField

from .models import Testimonial


class PublicTestimonialSerializer(serializers.ModelSerializer):
    avatar = CleanImageField(read_only=True)

    class Meta:
        model = Testimonial
        fields = ["id", "author_name", "author_role", "company", "quote", "avatar"]


class AdminTestimonialSerializer(serializers.ModelSerializer):
    avatar = CleanImageField(required=False, allow_null=True)

    class Meta:
        model = Testimonial
        fields = PublicTestimonialSerializer.Meta.fields + ["order", "is_published"]
