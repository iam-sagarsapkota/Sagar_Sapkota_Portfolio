import pytest

from apps.core.models import SiteSettings
from apps.profiles.models import Profile

from .factories import (
    BlogPostFactory,
    CertificationFactory,
    EducationFactory,
    ExperienceFactory,
    ProjectFactory,
    ProjectImageFactory,
    SkillCategoryFactory,
    SkillFactory,
    SocialLinkFactory,
    TestimonialFactory,
)

pytestmark = pytest.mark.django_db


def test_site_hides_private_fields(api):
    s = SiteSettings.load()
    s.contact_recipient_email = "secret-inbox@example.com"
    s.save()
    p = Profile.load()
    p.public_email = "hello@example.com"
    p.phone = "+977-123"
    p.show_phone = False
    p.save()

    body = api.get("/api/v1/public/site/").json()
    assert "contact_recipient_email" not in body["settings"]
    assert "secret-inbox" not in str(body)
    assert body["profile"]["public_email"] == "hello@example.com"
    assert body["profile"]["phone"] is None
    assert body["turnstile_site_key"] == "test-turnstile-site"


def test_site_shows_phone_only_when_enabled(api):
    p = Profile.load()
    p.phone, p.show_phone = "+977-123", True
    p.save()
    assert api.get("/api/v1/public/site/").json()["profile"]["phone"] == "+977-123"


def test_social_links_only_published(api):
    SocialLinkFactory(platform="Visible")
    SocialLinkFactory(platform="Hidden", is_published=False)
    links = api.get("/api/v1/public/site/").json()["social_links"]
    assert [link["platform"] for link in links] == ["Visible"]


def test_skills_grouped_and_published_only(api):
    cat = SkillCategoryFactory(name="Languages")
    SkillFactory(category=cat, name="Python")
    SkillFactory(category=cat, name="Secret", is_published=False)
    hidden_cat = SkillCategoryFactory(name="Hidden", is_published=False)
    SkillFactory(category=hidden_cat)
    data = api.get("/api/v1/public/skills/").json()
    assert [c["name"] for c in data] == ["Languages"]
    assert [s["name"] for s in data[0]["skills"]] == ["Python"]


def test_experience_payload(api):
    skill = SkillFactory()
    hidden_skill = SkillFactory(is_published=False)
    exp = ExperienceFactory()
    exp.technologies.set([skill, hidden_skill])
    ExperienceFactory(company="Hidden", is_published=False)
    EducationFactory()
    CertificationFactory()
    data = api.get("/api/v1/public/experience/").json()
    assert [e["company"] for e in data["experience"]] == ["Acme"]
    assert len(data["experience"][0]["technologies"]) == 1
    assert len(data["education"]) == 1 and len(data["certifications"]) == 1


def test_projects_list_filter_and_unpublished(api):
    django_skill = SkillFactory(icon_slug="django")
    a = ProjectFactory(title="A")
    a.tech_stack.add(django_skill)
    ProjectFactory(title="B")
    ProjectFactory(title="Hidden", is_published=False)

    data = api.get("/api/v1/public/projects/").json()
    assert data["count"] == 2
    assert "Hidden" not in str(data)

    filtered = api.get("/api/v1/public/projects/?tech=django").json()
    assert [p["title"] for p in filtered["results"]] == ["A"]

    assert api.get("/api/v1/public/projects/?page=99").json()["results"] == []
    assert api.get("/api/v1/public/projects/?page=abc").status_code == 200


def test_project_detail(api):
    p = ProjectFactory(slug="cool", description="<p>Hi</p>")
    ProjectImageFactory(project=p)
    ProjectImageFactory(project=p, is_published=False)
    ProjectFactory(slug="hidden", is_published=False)
    data = api.get("/api/v1/public/projects/cool/").json()
    assert data["description"] == "<p>Hi</p>"
    assert len(data["gallery"]) == 1
    assert api.get("/api/v1/public/projects/hidden/").status_code == 404
    assert api.get("/api/v1/public/projects/missing/").status_code == 404


def test_testimonials_and_blog(api):
    from django.utils import timezone

    TestimonialFactory()
    TestimonialFactory(author_name="Hidden", is_published=False)
    assert len(api.get("/api/v1/public/testimonials/").json()) == 1

    BlogPostFactory(slug="live", is_published=True, published_at=timezone.now())
    BlogPostFactory(slug="draft", is_published=False)
    BlogPostFactory(slug="future", is_published=True, published_at=timezone.now() + timezone.timedelta(days=3))
    assert [p["slug"] for p in api.get("/api/v1/public/blog/").json()] == ["live"]
    assert api.get("/api/v1/public/blog/live/").status_code == 200
    assert api.get("/api/v1/public/blog/draft/").status_code == 404


def test_public_responses_are_cacheable(api):
    resp = api.get("/api/v1/public/skills/")
    assert "s-maxage" in resp["Cache-Control"]
    assert "Set-Cookie" not in resp.headers


def test_sitemap_lists_only_published(api):
    from django.utils import timezone

    ProjectFactory(slug="shown")
    ProjectFactory(slug="secret", is_published=False)
    BlogPostFactory(slug="live-post", is_published=True, published_at=timezone.now())
    body = api.get("/sitemap.xml").content.decode()
    assert "/projects/shown" in body and "secret" not in body and "/blog/live-post" in body
