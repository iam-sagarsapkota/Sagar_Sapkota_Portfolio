"""Ongoing projects: repo validation, GitHub fetch + cache, public and admin API."""

import io
import json
import urllib.error
from unittest import mock

import pytest
from django.core.exceptions import ValidationError

from apps.projects import github
from apps.projects.models import OngoingProject

pytestmark = pytest.mark.django_db

SHA = "a" * 40


def _commit(i, msg="feat: thing\n\nbody"):
    return {
        "sha": f"{i:x}".rjust(40, "b"),
        "commit": {"message": msg, "committer": {"date": f"2026-12-0{i}T10:00:00Z"}},
        "html_url": "https://evil.example/x",
    }


class FakeResp(io.BytesIO):
    def __init__(self, data, link=""):
        super().__init__(json.dumps(data).encode())
        self.headers = {"Link": link} if link else {}

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def fake_github(commits, last_page=42):
    def urlopen(req, timeout):
        assert req.full_url.startswith("https://api.github.com/repos/")
        if "per_page=1" in req.full_url and req.full_url.rsplit("?", 1)[1] == "per_page=1":
            base = "https://api.github.com/x?per_page=1&page="
            link = f'<{base}2>; rel="next", <{base}{last_page}>; rel="last"'
            return FakeResp(commits[:1], link)
        return FakeResp(commits)

    return mock.patch("apps.projects.github.urllib.request.urlopen", side_effect=urlopen)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("octocat/hello-world", "octocat/hello-world"),
        ("https://github.com/octocat/hello-world", "octocat/hello-world"),
        ("github.com/octocat/hello.world.git", "octocat/hello.world"),
        ("  https://www.github.com/Octo-Cat/x_y/  ", "Octo-Cat/x_y"),
    ],
)
def test_normalize_repo(raw, expected):
    assert github.normalize_repo(raw) == expected


@pytest.mark.parametrize("raw", ["", "octocat", "a/b/c", "https://gitlab.com/a/b", "-bad/repo", "a/..", "a/b?x=1"])
def test_normalize_repo_rejects(raw):
    with pytest.raises(ValidationError):
        github.normalize_repo(raw)


def test_activity_shapes_commits_and_counts():
    with fake_github([_commit(i) for i in range(1, 8)]):
        data = github.repo_activity("octocat/hello")
    assert data["total_commits"] == 42
    assert len(data["commits"]) == 5
    first = data["commits"][0]
    assert first["message"] == "feat: thing"  # first line only
    assert first["sha"] == _commit(1)["sha"][:7]
    # URL is built from validated parts, never copied from the API.
    assert first["url"] == f"https://github.com/octocat/hello/commit/{_commit(1)['sha']}"
    assert data["last_commit_at"] == "2026-12-01T10:00:00Z"


def test_activity_skips_malformed_commits_and_truncates():
    bad = {"sha": "not-a-sha", "commit": {"message": "x"}}
    long = _commit(2, msg="x" * 500)
    with fake_github([bad, long], last_page=2):
        data = github.repo_activity("octocat/hello")
    assert [c["message"] for c in data["commits"]] == ["x" * 120]


def test_activity_is_cached_then_served_stale_when_github_fails():
    with fake_github([_commit(1)]) as m:
        github.repo_activity("octocat/hello")
        github.repo_activity("octocat/hello")
    assert m.call_count == 2  # one fetch (2 requests), second call hit the cache

    with (
        mock.patch.object(github, "FRESH_FOR", -1),
        mock.patch(
            "apps.projects.github.urllib.request.urlopen",
            side_effect=urllib.error.URLError("down"),
        ),
    ):
        stale = github.repo_activity("octocat/hello")
    assert stale["total_commits"] == 42


def test_activity_none_when_never_fetched():
    err = urllib.error.HTTPError("u", 404, "Not Found", {}, None)
    with mock.patch("apps.projects.github.urllib.request.urlopen", side_effect=err):
        assert github.repo_activity("octocat/missing") is None


def test_public_ongoing(api):
    OngoingProject.objects.create(title="Shown", repo="octocat/hello", progress=60)
    OngoingProject.objects.create(title="Hidden", repo="octocat/x", is_published=False)
    with fake_github([_commit(1)]):
        res = api.get("/api/v1/public/ongoing/")
    assert res.status_code == 200
    [item] = res.json()
    assert item["title"] == "Shown"
    assert item["progress"] == 60
    assert item["repo_url"] == "https://github.com/octocat/hello"
    assert item["github"]["total_commits"] == 42


def test_admin_create_normalizes_url_and_validates(admin_client):
    url = "/api/v1/admin-api/ongoing-projects/"
    res = admin_client.post(
        url,
        {"title": "WIP", "repo": "https://github.com/octocat/hello", "progress": 40},
        format="json",
    )
    assert res.status_code == 201, res.json()
    assert OngoingProject.objects.get().repo == "octocat/hello"
    assert admin_client.post(url, {"title": "x", "repo": "nope"}, format="json").status_code == 400
    over = {"title": "x", "repo": "a/b", "progress": 101}
    assert admin_client.post(url, over, format="json").status_code == 400
