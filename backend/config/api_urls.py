from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts import views as auth
from apps.blog.views import AdminBlogPostViewSet, PublicBlogDetailView, PublicBlogListView
from apps.contact.views import AdminContactMessageViewSet, ContactView
from apps.core.views_api import (
    AdminAuditLogViewSet,
    AdminOverviewView,
    AdminSiteSettingsViewSet,
    PublicSiteView,
)
from apps.experience.views import (
    AdminCertificationViewSet,
    AdminEducationViewSet,
    AdminExperienceViewSet,
    PublicExperienceView,
)
from apps.profiles.views import AdminProfileViewSet, AdminSocialLinkViewSet
from apps.projects.views import (
    AdminOngoingProjectViewSet,
    AdminProjectImageViewSet,
    AdminProjectViewSet,
    AdminTagViewSet,
    PublicOngoingProjectsView,
    PublicProjectDetailView,
    PublicProjectListView,
)
from apps.skills.views import AdminSkillCategoryViewSet, AdminSkillViewSet, PublicSkillsView
from apps.testimonials.views import AdminTestimonialViewSet, PublicTestimonialsView

router = DefaultRouter(trailing_slash=True)
router.include_root_view = False
router.register("social-links", AdminSocialLinkViewSet, basename="admin-social-link")
router.register("skill-categories", AdminSkillCategoryViewSet, basename="admin-skill-category")
router.register("skills", AdminSkillViewSet, basename="admin-skill")
router.register("experience", AdminExperienceViewSet, basename="admin-experience")
router.register("education", AdminEducationViewSet, basename="admin-education")
router.register("certifications", AdminCertificationViewSet, basename="admin-certification")
router.register("projects", AdminProjectViewSet, basename="admin-project")
router.register("project-images", AdminProjectImageViewSet, basename="admin-project-image")
router.register("tags", AdminTagViewSet, basename="admin-tag")
router.register("ongoing-projects", AdminOngoingProjectViewSet, basename="admin-ongoing-project")
router.register("testimonials", AdminTestimonialViewSet, basename="admin-testimonial")
router.register("blog-posts", AdminBlogPostViewSet, basename="admin-blog-post")
router.register("messages", AdminContactMessageViewSet, basename="admin-message")
router.register("audit-log", AdminAuditLogViewSet, basename="admin-audit-log")

singleton = {"get": "list", "patch": "partial_update_singleton"}

public = [
    path("site/", PublicSiteView.as_view(), name="public-site"),
    path("skills/", PublicSkillsView.as_view(), name="public-skills"),
    path("experience/", PublicExperienceView.as_view(), name="public-experience"),
    path("projects/", PublicProjectListView.as_view(), name="public-projects"),
    path("projects/<slug:slug>/", PublicProjectDetailView.as_view(), name="public-project-detail"),
    path("ongoing/", PublicOngoingProjectsView.as_view(), name="public-ongoing"),
    path("testimonials/", PublicTestimonialsView.as_view(), name="public-testimonials"),
    path("blog/", PublicBlogListView.as_view(), name="public-blog"),
    path("blog/<slug:slug>/", PublicBlogDetailView.as_view(), name="public-blog-detail"),
    path("contact/", ContactView.as_view(), name="public-contact"),
]

auth_urls = [
    path("csrf/", auth.CsrfView.as_view(), name="auth-csrf"),
    path("me/", auth.MeView.as_view(), name="auth-me"),
    path("login/", auth.LoginView.as_view(), name="auth-login"),
    path("2fa/verify/", auth.VerifyOTPView.as_view(), name="auth-2fa-verify"),
    path("logout/", auth.LogoutView.as_view(), name="auth-logout"),
    path("password/", auth.ChangePasswordView.as_view(), name="auth-password"),
    path("sessions/", auth.SessionListView.as_view(), name="auth-sessions"),
    path("sessions/<int:pk>/", auth.SessionRevokeView.as_view(), name="auth-session-revoke"),
    path("devices/", auth.DeviceListView.as_view(), name="auth-devices"),
    path("devices/<int:pk>/confirm/", auth.DeviceConfirmView.as_view(), name="auth-device-confirm"),
    path("devices/<int:pk>/", auth.DeviceDeleteView.as_view(), name="auth-device-delete"),
]

admin_api = [
    path("overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("site-settings/", AdminSiteSettingsViewSet.as_view(singleton), name="admin-site-settings"),
    path("profile/", AdminProfileViewSet.as_view(singleton), name="admin-profile"),
    path("", include(router.urls)),
]

urlpatterns = [
    path("public/", include(public)),
    path("auth/", include(auth_urls)),
    path("admin-api/", include(admin_api)),
]
