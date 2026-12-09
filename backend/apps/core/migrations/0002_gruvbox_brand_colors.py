import django.core.validators
from django.db import migrations, models

HEX = django.core.validators.RegexValidator("^#[0-9a-fA-F]{6}$", "Use a hex color such as #6d5dfc.")

OLD = {"primary_color": "#8b9cff", "accent_color": "#ffb547"}
NEW = {"primary_color": "#fabd2f", "accent_color": "#8ec07c"}


def to_gruvbox(apps, schema_editor):
    """Move rows still on the old defaults to the new theme; keep custom colors."""
    SiteSettings = apps.get_model("core", "SiteSettings")
    for field, old in OLD.items():
        SiteSettings.objects.filter(**{f"{field}__iexact": old}).update(**{field: NEW[field]})


def to_old(apps, schema_editor):
    SiteSettings = apps.get_model("core", "SiteSettings")
    for field, new in NEW.items():
        SiteSettings.objects.filter(**{f"{field}__iexact": new}).update(**{field: OLD[field]})


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]

    operations = [
        migrations.AlterField(
            model_name="sitesettings",
            name="primary_color",
            field=models.CharField(default="#fabd2f", max_length=7, validators=[HEX]),
        ),
        migrations.AlterField(
            model_name="sitesettings",
            name="accent_color",
            field=models.CharField(default="#8ec07c", max_length=7, validators=[HEX]),
        ),
        migrations.RunPython(to_gruvbox, to_old),
    ]
