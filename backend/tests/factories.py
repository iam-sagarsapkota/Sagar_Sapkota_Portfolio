import datetime

import factory
from django.contrib.auth import get_user_model

from apps.blog.models import BlogPost
from apps.contact.models import ContactMessage
from apps.experience.models import Certification, Education, Experience
from apps.profiles.models import SocialLink
from apps.projects.models import Project, ProjectImage, Tag
from apps.skills.models import Skill, SkillCategory
from apps.testimonials.models import Testimonial


class UserFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = get_user_model()
        skip_postgeneration_save = True

    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda o: f"{o.username}@example.com")
    password = factory.PostGenerationMethodCall("set_password", "correct-horse-battery-staple")

    @factory.post_generation
    def _save(obj, create, extracted, **kwargs):
        if create:
            obj.save()


class SkillCategoryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = SkillCategory

    name = factory.Sequence(lambda n: f"Category {n}")


class SkillFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Skill

    category = factory.SubFactory(SkillCategoryFactory)
    name = factory.Sequence(lambda n: f"Skill {n}")
    icon_slug = "python"


class SocialLinkFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = SocialLink

    platform = "GitHub"
    url = "https://github.com/example"
    icon_slug = "github"


class ExperienceFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Experience

    company = "Acme"
    role = "Engineer"
    start_date = datetime.date(2020, 1, 1)


class EducationFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Education

    institution = "University"
    degree = "BSc"


class CertificationFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Certification

    name = "Cert"
    issuer = "Issuer"


class TagFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Tag

    name = factory.Sequence(lambda n: f"tag{n}")
    slug = factory.Sequence(lambda n: f"tag{n}")


class ProjectFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Project

    title = factory.Sequence(lambda n: f"Project {n}")
    slug = factory.Sequence(lambda n: f"project-{n}")
    summary = "A project"


class ProjectImageFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ProjectImage

    project = factory.SubFactory(ProjectFactory)
    image = factory.django.ImageField(filename="x.png")


class TestimonialFactory(factory.django.DjangoModelFactory):
    __test__ = False

    class Meta:
        model = Testimonial

    author_name = "Jane"
    quote = "Great work."


class BlogPostFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = BlogPost

    title = factory.Sequence(lambda n: f"Post {n}")
    slug = factory.Sequence(lambda n: f"post-{n}")


class ContactMessageFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ContactMessage

    name = "Visitor"
    email = "visitor@example.com"
    message = "Hello there, nice site!"
