from django.core.validators import MaxValueValidator
from django.db import models

from apps.core.models import OrderedPublishable

from .icons import validate_icon_slug


class SkillCategory(OrderedPublishable):
    name = models.CharField(max_length=60, unique=True)

    class Meta(OrderedPublishable.Meta):
        verbose_name_plural = "skill categories"

    def __str__(self) -> str:
        return self.name


class Skill(OrderedPublishable):
    category = models.ForeignKey(SkillCategory, related_name="skills", on_delete=models.CASCADE)
    name = models.CharField(max_length=60)
    icon_slug = models.CharField(max_length=40, blank=True, validators=[validate_icon_slug])
    proficiency = models.PositiveSmallIntegerField(default=80, validators=[MaxValueValidator(100)])
    years_used = models.PositiveSmallIntegerField(default=0)
    is_featured = models.BooleanField(default=False)

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.name
