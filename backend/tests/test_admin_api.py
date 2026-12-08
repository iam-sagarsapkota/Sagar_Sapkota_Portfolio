import pytest

from apps.core.models import AuditLog
from apps.projects.models import Project

from .factories import ContactMessageFactory, ProjectFactory, SkillCategoryFactory, SkillFactory

pytestmark = pytest.mark.django_db


def test_profile_email_edit_reaches_public_site(admin_client, api):
    """Proves content is dynamic and the cache is invalidated on save (§16)."""
    assert api.get("/api/v1/public/site/").json()["profile"]["public_email"] == ""
    resp = admin_client.patch("/api/v1/admin-api/profile/", {"public_email": "new@example.com"}, format="json")
    assert resp.status_code == 200
    assert api.get("/api/v1/public/site/").json()["profile"]["public_email"] == "new@example.com"
    assert AuditLog.objects.filter(action="update", model="profiles.Profile").exists()


def test_profile_tagline_validation(admin_client):
    bad = admin_client.patch("/api/v1/admin-api/profile/", {"hero_tagline_list": ["x" * 61]}, format="json")
    assert bad.status_code == 400
    assert bad.json()["error"]["code"] == "invalid"


def test_site_settings_private_email_editable(admin_client):
    resp = admin_client.patch(
        "/api/v1/admin-api/site-settings/", {"contact_recipient_email": "me@example.com"}, format="json"
    )
    assert resp.status_code == 200
    assert resp.json()["contact_recipient_email"] == "me@example.com"
    bad = admin_client.patch("/api/v1/admin-api/site-settings/", {"primary_color": "red"}, format="json")
    assert bad.status_code == 400


def test_project_crud_and_audit(admin_client):
    skill = SkillFactory()
    resp = admin_client.post(
        "/api/v1/admin-api/projects/",
        {
            "title": "New",
            "slug": "new",
            "tech_stack": [skill.pk],
            "description": "<p>ok</p><script>x</script>",
        },
        format="json",
    )
    assert resp.status_code == 201, resp.json()
    pk = resp.json()["id"]
    assert Project.objects.get(pk=pk).description == "<p>ok</p>"

    assert (
        admin_client.patch(f"/api/v1/admin-api/projects/{pk}/", {"title": "Renamed"}, format="json").status_code == 200
    )
    log = AuditLog.objects.filter(action="update", object_id=str(pk)).first()
    assert log.changes["title"] == ["New", "Renamed"]

    assert admin_client.delete(f"/api/v1/admin-api/projects/{pk}/").status_code == 204
    assert AuditLog.objects.filter(action="delete", object_id=str(pk)).exists()


def test_https_only_urls(admin_client):
    for bad in ["javascript:alert(1)", "http://example.com", "data:text/html,hi"]:
        resp = admin_client.post(
            "/api/v1/admin-api/projects/", {"title": "t", "slug": "t", "live_url": bad}, format="json"
        )
        assert resp.status_code == 400, bad
    ok = admin_client.post(
        "/api/v1/admin-api/social-links/",
        {"platform": "Email", "url": "mailto:me@example.com", "icon_slug": "email"},
        format="json",
    )
    assert ok.status_code == 201


def test_icon_slug_allow_list(admin_client):
    cat = SkillCategoryFactory()
    bad = admin_client.post(
        "/api/v1/admin-api/skills/", {"category": cat.pk, "name": "X", "icon_slug": "<svg>"}, format="json"
    )
    assert bad.status_code == 400
    good = admin_client.post(
        "/api/v1/admin-api/skills/",
        {"category": cat.pk, "name": "Django", "icon_slug": "django"},
        format="json",
    )
    assert good.status_code == 201
    assert admin_client.get(f"/api/v1/admin-api/skills/?category={cat.pk}").json()[0]["name"] == "Django"


def test_reorder(admin_client):
    a, b, c = ProjectFactory(), ProjectFactory(), ProjectFactory()
    resp = admin_client.post("/api/v1/admin-api/projects/reorder/", {"ids": [c.pk, a.pk, b.pk]}, format="json")
    assert resp.status_code == 200
    assert list(Project.objects.order_by("order").values_list("pk", flat=True)) == [c.pk, a.pk, b.pk]
    bad = admin_client.post("/api/v1/admin-api/projects/reorder/", {"ids": ["x"]}, format="json")
    assert bad.status_code == 400
    assert admin_client.post("/api/v1/admin-api/tags/reorder/", {"ids": []}, format="json").status_code == 404


def test_experience_date_validation(admin_client):
    resp = admin_client.post(
        "/api/v1/admin-api/experience/",
        {"company": "A", "role": "B", "start_date": "2022-01-01", "end_date": "2021-01-01"},
        format="json",
    )
    assert resp.status_code == 400
    ok = admin_client.post(
        "/api/v1/admin-api/experience/",
        {"company": "A", "role": "B", "start_date": "2022-01-01", "achievements": ["Shipped"]},
        format="json",
    )
    assert ok.status_code == 201


def test_messages_inbox(admin_client):
    m = ContactMessageFactory()
    ContactMessageFactory(is_spam=True)
    assert len(admin_client.get("/api/v1/admin-api/messages/").json()["results"]) == 1
    assert len(admin_client.get("/api/v1/admin-api/messages/?box=spam").json()["results"]) == 1
    assert len(admin_client.get("/api/v1/admin-api/messages/?box=unread").json()["results"]) == 1
    resp = admin_client.patch(
        f"/api/v1/admin-api/messages/{m.pk}/", {"is_read": True, "message": "hack"}, format="json"
    )
    assert resp.status_code == 200
    m.refresh_from_db()
    assert m.is_read and m.message != "hack"  # message body is read-only
    assert admin_client.post("/api/v1/admin-api/messages/", {}).status_code == 405
    assert admin_client.delete(f"/api/v1/admin-api/messages/{m.pk}/").status_code == 204


def test_overview(admin_client):
    ContactMessageFactory()
    data = admin_client.get("/api/v1/admin-api/overview/").json()
    assert data["unread_messages"] == 1
    assert data["messages_per_day"][0]["count"] == 1


def test_other_resources_crud(admin_client):
    cases = [
        ("skill-categories", {"name": "DevOps"}),
        ("education", {"institution": "Uni", "degree": "BSc"}),
        ("certifications", {"name": "AWS", "issuer": "Amazon", "credential_url": "https://x.example"}),
        ("tags", {"name": "Web", "slug": "web"}),
        ("testimonials", {"author_name": "A", "quote": "Great"}),
        ("blog-posts", {"title": "Hi", "slug": "hi", "content": "<p onclick='x'>Hi</p>"}),
    ]
    for resource, payload in cases:
        resp = admin_client.post(f"/api/v1/admin-api/{resource}/", payload, format="json")
        assert resp.status_code == 201, (resource, resp.json())
    from apps.blog.models import BlogPost

    assert BlogPost.objects.get(slug="hi").content == "<p>Hi</p>"
