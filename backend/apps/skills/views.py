from django.db.models import Prefetch

from apps.core.public import PublicAPIView
from apps.core.viewsets import AdminModelViewSet

from .models import Skill, SkillCategory
from .serializers import AdminSkillCategorySerializer, AdminSkillSerializer, PublicSkillCategorySerializer


class PublicSkillsView(PublicAPIView):
    cache_key = "skills"

    def build(self, request, **kwargs):
        categories = SkillCategory.objects.filter(is_published=True).prefetch_related(
            Prefetch("skills", queryset=Skill.objects.order_by("order", "id"))
        )
        return PublicSkillCategorySerializer(categories, many=True).data


class AdminSkillCategoryViewSet(AdminModelViewSet):
    queryset = SkillCategory.objects.all()
    serializer_class = AdminSkillCategorySerializer


class AdminSkillViewSet(AdminModelViewSet):
    queryset = Skill.objects.select_related("category")
    serializer_class = AdminSkillSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category")
        return qs.filter(category_id=category) if category and category.isdigit() else qs
