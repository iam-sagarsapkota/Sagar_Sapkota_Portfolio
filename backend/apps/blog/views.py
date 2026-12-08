from django.utils import timezone

from apps.core.public import PublicAPIView
from apps.core.viewsets import AdminModelViewSet

from .models import BlogPost
from .serializers import AdminBlogPostSerializer, PublicBlogDetailSerializer, PublicBlogListSerializer


def _live_posts():
    return BlogPost.objects.filter(is_published=True, published_at__lte=timezone.now()).prefetch_related("tags")


class PublicBlogListView(PublicAPIView):
    cache_key = "blog"

    def build(self, request, **kwargs):
        return PublicBlogListSerializer(_live_posts()[:50], many=True).data


class PublicBlogDetailView(PublicAPIView):
    cache_key = "blogpost"

    def build(self, request, slug=None, **kwargs):
        post = _live_posts().filter(slug=slug).first()
        return PublicBlogDetailSerializer(post).data if post else None


class AdminBlogPostViewSet(AdminModelViewSet):
    queryset = BlogPost.objects.prefetch_related("tags")
    serializer_class = AdminBlogPostSerializer
