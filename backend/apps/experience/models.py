from django.db import models

from apps.core.models import OrderedPublishable
from apps.core.uploads import image_upload_to


class Experience(OrderedPublishable):
    company = models.CharField(max_length=120)
    role = models.CharField(max_length=120)
    location = models.CharField(max_length=120, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)  # null = present
    description = models.TextField(blank=True)
    achievements = models.JSONField(default=list, blank=True)
    technologies = models.ManyToManyField("skills.Skill", blank=True, related_name="experiences")
    company_logo = models.ImageField(upload_to=image_upload_to, blank=True)

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return f"{self.role} @ {self.company}"


class Education(OrderedPublishable):
    institution = models.CharField(max_length=160)
    degree = models.CharField(max_length=120)
    field = models.CharField(max_length=120, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True)

    class Meta(OrderedPublishable.Meta):
        verbose_name_plural = "education"

    def __str__(self) -> str:
        return f"{self.degree}, {self.institution}"


class Certification(OrderedPublishable):
    name = models.CharField(max_length=160)
    issuer = models.CharField(max_length=120)
    issue_date = models.DateField(null=True, blank=True)
    credential_url = models.URLField(max_length=300, blank=True)
    badge_image = models.ImageField(upload_to=image_upload_to, blank=True)

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.name
