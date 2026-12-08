from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.core.sitemap import sitemap
from apps.core.views import health

urlpatterns = [
    path("health/", health, name="health"),
    path("sitemap.xml", sitemap, name="sitemap"),
    path("api/v1/", include("config.api_urls")),
    path(settings.DJANGO_ADMIN_URL, admin.site.urls),
]

if getattr(settings, "SPECTACULAR_DOCS_ENABLED", False):
    urlpatterns += [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    ]

if settings.DEBUG:
    from django.conf.urls.static import static

    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

handler404 = "apps.core.views.not_found"
handler500 = "apps.core.views.server_error"
