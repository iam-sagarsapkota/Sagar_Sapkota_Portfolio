"""Versioned cache for public API responses.

Every dashboard save bumps the version, so all cached public responses are
invalidated at once without having to know their keys.
"""

from django.core.cache import cache

VERSION_KEY = "public:version"
PUBLIC_TTL = 300


def public_version() -> int:
    return cache.get_or_set(VERSION_KEY, 1, timeout=None)


def bump_public_version(**_kwargs) -> None:
    try:
        cache.incr(VERSION_KEY)
    except ValueError:
        cache.set(VERSION_KEY, 2, timeout=None)


def cached_public(key: str, producer):
    full_key = f"public:v{public_version()}:{key}"
    return cache.get_or_set(full_key, producer, timeout=PUBLIC_TTL)
