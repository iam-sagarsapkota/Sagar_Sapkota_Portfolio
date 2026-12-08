from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from .sanitize import sanitize_html
from .uploads import image_upload_to

hex_color = RegexValidator(r"^#[0-9a-fA-F]{6}$", "Use a hex color such as #6d5dfc.")


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class OrderedPublishable(TimeStampedModel):
    """Base for lists the dashboard reorders by drag-and-drop."""

    order = models.PositiveIntegerField(default=0, db_index=True)
    is_published = models.BooleanField(default=True, db_index=True)

    class Meta:
        abstract = True
        ordering = ["order", "id"]


class SingletonModel(TimeStampedModel):
    """A model with exactly one row (pk=1)."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):  # pragma: no cover - singletons are never deleted
        raise RuntimeError("Singleton rows cannot be deleted.")

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class SiteSettings(SingletonModel):
    site_title = models.CharField(max_length=120, default="Portfolio")
    meta_description = models.CharField(max_length=300, blank=True)
    og_image = models.ImageField(upload_to=image_upload_to, blank=True)
    favicon = models.ImageField(upload_to=image_upload_to, blank=True)
    primary_color = models.CharField(max_length=7, default="#7c5cff", validators=[hex_color])
    accent_color = models.CharField(max_length=7, default="#22d3ee", validators=[hex_color])
    maintenance_mode = models.BooleanField(default=False)
    analytics_enabled = models.BooleanField(default=False)
    contact_form_enabled = models.BooleanField(default=True)
    # Private: never exposed through the public API.
    contact_recipient_email = models.EmailField(blank=True)

    class Meta:
        verbose_name = "site settings"
        verbose_name_plural = "site settings"

    def __str__(self) -> str:
        return self.site_title


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=40)  # create / update / delete / login / ...
    model = models.CharField(max_length=80, blank=True)
    object_id = models.CharField(max_length=64, blank=True)
    changes = models.JSONField(default=dict, blank=True)
    ip_hash = models.CharField(max_length=64, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self) -> str:
        return f"{self.timestamp:%Y-%m-%d %H:%M} {self.actor} {self.action} {self.model}"


class RichTextMixin(models.Model):
    """Sanitizes the fields named in RICH_TEXT_FIELDS on every save (rule 9.3)."""

    RICH_TEXT_FIELDS: tuple[str, ...] = ()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        for field in self.RICH_TEXT_FIELDS:
            setattr(self, field, sanitize_html(getattr(self, field) or ""))
        super().save(*args, **kwargs)
