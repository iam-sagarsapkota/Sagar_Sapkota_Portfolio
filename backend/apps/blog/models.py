from django.db import models

from apps.core.models import RichTextMixin, TimeStampedModel
from apps.core.uploads import image_upload_to


class BlogPost(RichTextMixin, TimeStampedModel):
    RICH_TEXT_FIELDS = ("content",)

    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=160, unique=True)
    excerpt = models.CharField(max_length=300, blank=True)
    content = models.TextField(blank=True)
    cover = models.ImageField(upload_to=image_upload_to, blank=True)
    tags = models.ManyToManyField("projects.Tag", blank=True, related_name="posts")
    published_at = models.DateTimeField(null=True, blank=True)
    is_published = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ["-published_at", "-id"]

    def __str__(self) -> str:
        return self.title
