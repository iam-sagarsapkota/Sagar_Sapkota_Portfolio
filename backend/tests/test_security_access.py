"""Every admin endpoint must refuse: anonymous, non-staff, and staff without 2FA."""

import pytest

from .factories import ContactMessageFactory, ProjectFactory, SkillFactory

ADMIN_LIST_URLS = [
    "/api/v1/admin-api/overview/",
    "/api/v1/admin-api/site-settings/",
    "/api/v1/admin-api/profile/",
    "/api/v1/admin-api/social-links/",
    "/api/v1/admin-api/skill-categories/",
    "/api/v1/admin-api/skills/",
    "/api/v1/admin-api/experience/",
    "/api/v1/admin-api/education/",
    "/api/v1/admin-api/certifications/",
    "/api/v1/admin-api/projects/",
    "/api/v1/admin-api/project-images/",
    "/api/v1/admin-api/tags/",
    "/api/v1/admin-api/ongoing-projects/",
    "/api/v1/admin-api/testimonials/",
    "/api/v1/admin-api/blog-posts/",
    "/api/v1/admin-api/messages/",
    "/api/v1/admin-api/audit-log/",
    "/api/v1/auth/sessions/",
    "/api/v1/auth/devices/",
]


@pytest.fixture
def objects(db):
    return {"project": ProjectFactory(), "skill": SkillFactory(), "message": ContactMessageFactory()}


@pytest.mark.django_db
@pytest.mark.parametrize("url", ADMIN_LIST_URLS)
@pytest.mark.parametrize("client_name", ["api", "non_staff_client", "password_only_client"])
def test_admin_get_denied(request, url, client_name):
    client = request.getfixturevalue(client_name)
    assert client.get(url).status_code in (401, 403)


@pytest.mark.django_db
@pytest.mark.parametrize("client_name", ["api", "non_staff_client", "password_only_client"])
def test_admin_writes_denied(request, client_name, objects):
    client = request.getfixturevalue(client_name)
    p, s, m = objects["project"], objects["skill"], objects["message"]
    assert client.post("/api/v1/admin-api/projects/", {"title": "x", "slug": "x"}).status_code in (401, 403)
    assert client.patch(f"/api/v1/admin-api/projects/{p.pk}/", {"title": "y"}).status_code in (401, 403)
    assert client.delete(f"/api/v1/admin-api/skills/{s.pk}/").status_code in (401, 403)
    assert client.delete(f"/api/v1/admin-api/messages/{m.pk}/").status_code in (401, 403)
    assert client.patch("/api/v1/admin-api/profile/", {"public_email": "a@b.co"}).status_code in (401, 403)
    assert client.post("/api/v1/auth/password/", {}).status_code in (401, 403)


@pytest.mark.django_db
@pytest.mark.parametrize("url", ADMIN_LIST_URLS)
def test_admin_get_allowed_with_2fa(admin_client, url):
    assert admin_client.get(url).status_code == 200


def test_health_bypasses_host_check(api, settings):
    settings.ALLOWED_HOSTS = ["sagarsapkota.work"]
    resp = api.get("/health/", HTTP_HOST="127.0.0.1:8000")
    assert resp.status_code == 200 and resp.json() == {"status": "ok"}
    assert api.get("/api/v1/public/site/", HTTP_HOST="evil.example").status_code == 400


def test_health_reveals_nothing(api):
    resp = api.get("/health/")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
    assert "Server" not in resp.headers or "Django" not in resp.headers.get("Server", "")


@pytest.mark.django_db
def test_security_headers_present(api):
    resp = api.get("/api/v1/public/site/")
    assert resp["X-Frame-Options"] == "DENY"
    assert resp["X-Content-Type-Options"] == "nosniff"
    assert "camera=()" in resp["Permissions-Policy"]
    assert "frame-ancestors 'none'" in resp["Content-Security-Policy"]


@pytest.mark.django_db
def test_unknown_url_is_json_404(api):
    resp = api.get("/api/v1/nope/")
    assert resp.status_code == 404


DASH = "logindash.example.test"


@pytest.fixture
def dashboard_host(settings):
    settings.DASHBOARD_HOST = DASH
    settings.ALLOWED_HOSTS = ["example.test", DASH]


@pytest.mark.parametrize(
    "path",
    ["/api/v1/auth/me/", "/api/v1/auth/login/", "/api/v1/admin-api/overview/"],
)
def test_dashboard_endpoints_hidden_on_public_host(admin_client, dashboard_host, path):
    res = admin_client.get(path, HTTP_HOST="example.test")
    assert res.status_code == 404


def test_django_admin_hidden_on_public_host(admin_client, dashboard_host, settings):
    res = admin_client.get("/" + settings.DJANGO_ADMIN_URL, HTTP_HOST="example.test")
    assert res.status_code == 404


def test_dashboard_endpoints_served_on_dashboard_host(admin_client, dashboard_host):
    assert admin_client.get("/api/v1/auth/me/", HTTP_HOST=DASH).status_code == 200
    assert admin_client.get("/api/v1/admin-api/overview/", HTTP_HOST=DASH).status_code == 200


def test_csrf_and_public_api_stay_on_public_host(api, dashboard_host, db):
    assert api.get("/api/v1/auth/csrf/", HTTP_HOST="example.test").status_code == 200
    assert api.get("/api/v1/public/site/", HTTP_HOST="example.test").status_code == 200
