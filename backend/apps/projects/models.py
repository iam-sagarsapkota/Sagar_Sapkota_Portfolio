from django.core.validators import MaxValueValidator
from django.db import models

from apps.core.models import OrderedPublishable, RichTextMixin, TimeStampedModel
from apps.core.uploads import image_upload_to

from .github import validate_repo


class Tag(TimeStampedModel):
    name = models.CharField(max_length=40, unique=True)
    slug = models.SlugField(max_length=40, unique=True)

    def __str__(self) -> str:
        return self.name


class Project(RichTextMixin, OrderedPublishable):
    RICH_TEXT_FIELDS = ("description",)

    class Status(models.TextChoices):
        COMPLETED = "completed", "Completed"
        IN_PROGRESS = "in_progress", "In progress"
        ARCHIVED = "archived", "Archived"

    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=140, unique=True)
    summary = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)  # sanitized rich text
    cover_image = models.ImageField(upload_to=image_upload_to, blank=True)
    tech_stack = models.ManyToManyField("skills.Skill", blank=True, related_name="projects")
    tags = models.ManyToManyField(Tag, blank=True, related_name="projects")
    live_url = models.URLField(max_length=300, blank=True)
    repo_url = models.URLField(max_length=300, blank=True)
    role = models.CharField(max_length=120, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    is_featured = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.COMPLETED)

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.title


class ProjectImage(OrderedPublishable):
    project = models.ForeignKey(Project, related_name="gallery", on_delete=models.CASCADE)
    image = models.ImageField(upload_to=image_upload_to)
    caption = models.CharField(max_length=200, blank=True)
    alt_text = models.CharField(max_length=200, blank=True)

    class Meta(OrderedPublishable.Meta):
        pass


class OngoingProject(OrderedPublishable):
    """Work in progress, shown with live commits from its public GitHub repo."""

    title = models.CharField(max_length=120)
    repo = models.CharField(max_length=140, validators=[validate_repo], help_text="owner/name")
    description = models.TextField(max_length=500, blank=True)
    progress = models.PositiveSmallIntegerField(default=0, validators=[MaxValueValidator(100)])

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.title
