from django.db import models

from apps.core.models import OrderedPublishable, RichTextMixin, SingletonModel
from apps.core.uploads import document_upload_to, image_upload_to

from .social import validate_social_slug


class Profile(RichTextMixin, SingletonModel):
    RICH_TEXT_FIELDS = ("long_bio",)

    full_name = models.CharField(max_length=120, blank=True)
    headline = models.CharField(max_length=160, blank=True)
    short_bio = models.CharField(max_length=500, blank=True)
    long_bio = models.TextField(blank=True)  # sanitized rich text
    public_email = models.EmailField(blank=True)
    phone = models.CharField(max_length=32, blank=True)
    show_phone = models.BooleanField(default=False)  # hidden by default
    location = models.CharField(max_length=120, blank=True)
    years_of_experience = models.PositiveSmallIntegerField(default=0)
    avatar = models.ImageField(upload_to=image_upload_to, blank=True)
    resume_pdf = models.FileField(upload_to=document_upload_to, blank=True)
    available_for_work = models.BooleanField(default=True)
    hero_tagline_list = models.JSONField(default=list, blank=True)  # rotating words

    def __str__(self) -> str:
        return self.full_name or "Profile"


class SocialLink(OrderedPublishable):
    platform = models.CharField(max_length=40)
    url = models.URLField(max_length=300)
    icon_slug = models.CharField(max_length=40, blank=True, validators=[validate_social_slug])

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.platform
