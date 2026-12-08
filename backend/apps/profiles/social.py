"""Allow-list of social icon slugs (keys of frontend/src/lib/socialIcons.ts)."""

from django.core.exceptions import ValidationError

SOCIAL_ICON_SLUGS = frozenset(
    {
        "github",
        "gitlab",
        "linkedin",
        "x",
        "instagram",
        "youtube",
        "medium",
        "dev",
        "stackoverflow",
        "facebook",
        "dribbble",
        "behance",
        "discord",
        "telegram",
        "email",
        "website",
    }
)


def validate_social_slug(value: str) -> None:
    if value and value not in SOCIAL_ICON_SLUGS:
        raise ValidationError("Unknown social icon.")
