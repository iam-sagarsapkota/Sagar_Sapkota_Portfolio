from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.contact.models import ContactMessage


class Command(BaseCommand):
    help = "Delete contact messages older than CONTACT_RETENTION_DAYS (privacy retention)."

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(days=settings.CONTACT_RETENTION_DAYS)
        deleted, _ = ContactMessage.objects.filter(created_at__lt=cutoff).delete()
        self.stdout.write(f"Deleted {deleted} message(s) older than {settings.CONTACT_RETENTION_DAYS} days.")
