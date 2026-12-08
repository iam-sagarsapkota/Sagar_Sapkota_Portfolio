from rest_framework import serializers

from .models import Skill, SkillCategory


class PublicSkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ["id", "name", "icon_slug", "proficiency", "years_used", "is_featured"]


class PublicSkillCategorySerializer(serializers.ModelSerializer):
    skills = serializers.SerializerMethodField()

    class Meta:
        model = SkillCategory
        fields = ["id", "name", "skills"]

    def get_skills(self, obj):
        published = [s for s in obj.skills.all() if s.is_published]
        return PublicSkillSerializer(published, many=True).data


class AdminSkillCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillCategory
        fields = ["id", "name", "order", "is_published"]


class AdminSkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = [
            "id",
            "category",
            "name",
            "icon_slug",
            "proficiency",
            "years_used",
            "is_featured",
            "order",
            "is_published",
        ]
