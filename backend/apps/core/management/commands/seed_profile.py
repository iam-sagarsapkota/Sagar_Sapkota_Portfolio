from django.conf import settings
from django.core.management.base import BaseCommand

from apps.core.models import SiteSettings
from apps.profiles.models import Profile
from apps.skills.models import SkillCategory

DEFAULT_CATEGORIES = ["Languages", "Frameworks", "Databases", "DevOps", "Tools"]


class Command(BaseCommand):
    help = "Seed the profile from SEED_* environment variables. Never overwrites edited values."

    def handle(self, *args, **options):
        profile = Profile.load()
        seeds = {
            "full_name": settings.SEED_FULL_NAME,
            "public_email": settings.SEED_PUBLIC_EMAIL,
            "headline": settings.SEED_TITLE,
            "years_of_experience": settings.SEED_YEARS_EXPERIENCE,
        }
        filled = []
        for field, value in seeds.items():
            if value and not getattr(profile, field):
                setattr(profile, field, value)
                filled.append(field)
        if not profile.hero_tagline_list and settings.SEED_TITLE:
            years = settings.SEED_YEARS_EXPERIENCE
            profile.hero_tagline_list = [
                settings.SEED_TITLE,
                f"{years}+ Years of Experience" if years else "Builder",
                "Django · React · Cloud",
            ]
            filled.append("hero_tagline_list")
        profile.save()

        site = SiteSettings.load()
        if site.site_title == "Portfolio" and settings.SEED_FULL_NAME:
            site.site_title = f"{settings.SEED_FULL_NAME} — {settings.SEED_TITLE or 'Portfolio'}"
            site.save()
            filled.append("site_title")

        if not SkillCategory.objects.exists():
            for i, name in enumerate(DEFAULT_CATEGORIES):
                SkillCategory.objects.create(name=name, order=i)
            filled.append("skill_categories")

        self.stdout.write(self.style.SUCCESS(f"Seeded: {', '.join(filled) or 'nothing (already set)'}"))
