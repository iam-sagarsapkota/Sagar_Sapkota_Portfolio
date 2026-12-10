"""Recent commits of a public GitHub repository, for the "ongoing" section.

Fetched server-side (the browser never calls GitHub, so the CSP stays as is)
and cached in Redis: fresh for 15 minutes; if GitHub is down or rate-limits
us, the last good copy keeps being served for up to a week.
"""

import json
import logging
import re
import time
import urllib.request

from django.conf import settings
from django.core.cache import cache
from django.core.exceptions import ValidationError

logger = logging.getLogger(__name__)

API = "https://api.github.com"
FRESH_FOR = 15 * 60
KEEP_FOR = 7 * 24 * 3600
COMMITS_SHOWN = 5
MESSAGE_MAX = 120

REPO_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})/[A-Za-z0-9._-]{1,100}$")
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
LAST_PAGE_RE = re.compile(r'[?&]page=(\d+)>;\s*rel="last"')


def normalize_repo(value: str) -> str:
    """'owner/name', or a github.com URL to it, → 'owner/name'."""
    repo = (value or "").strip()
    repo = re.sub(r"^(https?://)?(www\.)?github\.com/", "", repo, flags=re.IGNORECASE)
    repo = re.sub(r"(\.git)?/*$", "", repo)
    if not REPO_RE.match(repo) or repo.split("/")[1] in {".", ".."}:
        raise ValidationError("Use a GitHub repository like owner/name or its github.com URL.")
    return repo


def validate_repo(value: str) -> None:
    if normalize_repo(value) != value:
        raise ValidationError("Use the owner/name form, e.g. octocat/hello-world.")


def _get(path: str):
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "portfolio-site",
    }
    if settings.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
    req = urllib.request.Request(API + path, headers=headers)  # noqa: S310  # nosec B310 - fixed https host
    with urllib.request.urlopen(req, timeout=4) as resp:  # noqa: S310  # nosec B310
        return json.loads(resp.read()), resp.headers


def _commit(repo: str, raw: dict) -> dict | None:
    sha = raw.get("sha", "")
    if not SHA_RE.match(sha):
        return None
    info = raw.get("commit") or {}
    first_line = (info.get("message") or "").strip().splitlines()[:1]
    when = (info.get("committer") or {}).get("date") or (info.get("author") or {}).get("date")
    return {
        "sha": sha[:7],
        "message": first_line[0][:MESSAGE_MAX] if first_line else "",
        "date": when,
        # Built from validated parts, never taken from the API response.
        "url": f"https://github.com/{repo}/commit/{sha}",
    }


def _fetch(repo: str) -> dict:
    raw, _ = _get(f"/repos/{repo}/commits?per_page={COMMITS_SHOWN}")
    commits = [c for c in (_commit(repo, r) for r in raw[:COMMITS_SHOWN]) if c]
    # Total on the default branch: ask for 1 per page; the "last" page number is the count.
    one, headers = _get(f"/repos/{repo}/commits?per_page=1")
    match = LAST_PAGE_RE.search(headers.get("Link", ""))
    total = int(match.group(1)) if match else len(one)
    return {
        "commits": commits,
        "total_commits": total,
        "last_commit_at": commits[0]["date"] if commits else None,
    }


def repo_activity(repo: str) -> dict | None:
    """Latest commits + total for a repo, or None if never fetched successfully."""
    key = f"github:{repo}"
    entry = cache.get(key)
    if entry and time.time() - entry["at"] < FRESH_FOR:
        return entry["data"]
    try:
        data = _fetch(repo)
    except OSError, ValueError, KeyError, TypeError, AttributeError:
        logger.warning("github fetch failed", extra={"event": "github_error", "repo": repo})
        return entry["data"] if entry else None
    cache.set(key, {"at": time.time(), "data": data}, timeout=KEEP_FOR)
    return data
