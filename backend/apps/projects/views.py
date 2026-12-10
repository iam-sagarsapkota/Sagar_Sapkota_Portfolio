from django.core.paginator import EmptyPage, Paginator
from django.db.models import Prefetch

from apps.core.public import PublicAPIView
from apps.core.viewsets import AdminModelViewSet

from .models import OngoingProject, Project, ProjectImage, Tag
from .serializers import (
    AdminOngoingProjectSerializer,
    AdminProjectImageSerializer,
    AdminProjectSerializer,
    PublicOngoingProjectSerializer,
    PublicProjectDetailSerializer,
    PublicProjectListSerializer,
    TagSerializer,
)

PAGE_SIZE = 12


def _published():
    return Project.objects.filter(is_published=True).prefetch_related("tech_stack", "tags")


class PublicProjectListView(PublicAPIView):
    cache_key = "projects"

    def build(self, request, **kwargs):
        qs = _published()
        tech = request.query_params.get("tech", "")[:40]
        if tech:
            qs = qs.filter(tech_stack__icon_slug=tech, tech_stack__is_published=True).distinct()
        featured = request.query_params.get("featured")
        if featured == "1":
            qs = qs.filter(is_featured=True)
        try:
            page_number = max(1, int(request.query_params.get("page", 1)))
        except ValueError:
            page_number = 1
        paginator = Paginator(qs, PAGE_SIZE)
        try:
            page = paginator.page(page_number)
        except EmptyPage:
            return {
                "count": paginator.count,
                "page": page_number,
                "num_pages": paginator.num_pages,
                "results": [],
            }
        return {
            "count": paginator.count,
            "page": page_number,
            "num_pages": paginator.num_pages,
            "results": PublicProjectListSerializer(page.object_list, many=True).data,
        }


class PublicProjectDetailView(PublicAPIView):
    cache_key = "project"

    def build(self, request, slug=None, **kwargs):
        project = (
            _published()
            .prefetch_related(Prefetch("gallery", queryset=ProjectImage.objects.order_by("order", "id")))
            .filter(slug=slug)
            .first()
        )
        return PublicProjectDetailSerializer(project).data if project else None


class AdminProjectViewSet(AdminModelViewSet):
    queryset = Project.objects.prefetch_related("tech_stack", "tags")
    serializer_class = AdminProjectSerializer


class AdminProjectImageViewSet(AdminModelViewSet):
    queryset = ProjectImage.objects.all()
    serializer_class = AdminProjectImageSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        project = self.request.query_params.get("project")
        return qs.filter(project_id=project) if project and project.isdigit() else qs


class AdminTagViewSet(AdminModelViewSet):
    queryset = Tag.objects.order_by("name")
    serializer_class = TagSerializer


class PublicOngoingProjectsView(PublicAPIView):
    cache_key = "ongoing"

    def build(self, request, **kwargs):
        published = OngoingProject.objects.filter(is_published=True)
        return PublicOngoingProjectSerializer(published, many=True).data


class AdminOngoingProjectViewSet(AdminModelViewSet):
    queryset = OngoingProject.objects.all()
    serializer_class = AdminOngoingProjectSerializer
