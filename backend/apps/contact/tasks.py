import logging

from django.conf import settings
from django.core.mail import send_mail
from django.tasks import task

from apps.core.models import SiteSettings

from .models import ContactMessage

logger = logging.getLogger(__name__)


@task()
def notify_new_message(message_id: int) -> None:
    recipient = SiteSettings.load().contact_recipient_email
    msg = ContactMessage.objects.filter(pk=message_id).first()
    if not recipient or msg is None:
        return
    try:
        send_mail(
            subject=f"[Portfolio] New message from {msg.name}",
            message=(f"From: {msg.name} <{msg.email}>\nSubject: {msg.subject or '(none)'}\n\n{msg.message}\n"),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
        )
    except OSError:
        # SMTP problems must not lose the message: it is already stored in the inbox.
        logger.warning("contact notification email failed", extra={"event": "email_failed"})
