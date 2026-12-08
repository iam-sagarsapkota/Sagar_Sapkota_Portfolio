from django.db import models

from apps.core.models import OrderedPublishable
from apps.core.uploads import image_upload_to


class Testimonial(OrderedPublishable):
    author_name = models.CharField(max_length=120)
    author_role = models.CharField(max_length=120, blank=True)
    company = models.CharField(max_length=120, blank=True)
    quote = models.TextField(max_length=1500)
    avatar = models.ImageField(upload_to=image_upload_to, blank=True)

    class Meta(OrderedPublishable.Meta):
        pass

    def __str__(self) -> str:
        return self.author_name
