"""Enrol the FIRST TOTP device for a staff user, from inside the container.

Later devices are managed from the dashboard Security page. Doing the first
enrolment here means a stolen password alone can never be used to register an
attacker's authenticator.

    docker compose exec backend python manage.py setup_totp <username>
"""

import io

import qrcode
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django_otp.plugins.otp_totp.models import TOTPDevice


class Command(BaseCommand):
    help = "Create a TOTP device for a staff user and print a QR code to scan."

    def add_arguments(self, parser):
        parser.add_argument("username")
        parser.add_argument("--name", default="Authenticator")
        parser.add_argument("--replace", action="store_true", help="Remove existing devices first.")

    def handle(self, username, name, replace, **options):
        user = get_user_model().objects.filter(username=username, is_staff=True).first()
        if user is None:
            raise CommandError("No staff user with that username.")
        if replace:
            TOTPDevice.objects.filter(user=user).delete()
        device = TOTPDevice.objects.create(user=user, name=name, confirmed=True)

        qr = qrcode.QRCode(border=1)
        qr.add_data(device.config_url)
        buf = io.StringIO()
        qr.print_ascii(out=buf, invert=True)
        self.stdout.write(buf.getvalue())
        self.stdout.write("Scan the QR code with your authenticator app.")
        self.stdout.write("If you cannot scan it, add this URL manually (keep it secret):")
        self.stdout.write(device.config_url)
