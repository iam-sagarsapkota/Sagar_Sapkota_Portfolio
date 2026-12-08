from apps.core.public import PublicAPIView
from apps.core.viewsets import AdminModelViewSet

from .models import Certification, Education, Experience
from .serializers import (
    AdminCertificationSerializer,
    AdminEducationSerializer,
    AdminExperienceSerializer,
    PublicCertificationSerializer,
    PublicEducationSerializer,
    PublicExperienceSerializer,
)


class PublicExperienceView(PublicAPIView):
    cache_key = "experience"

    def build(self, request, **kwargs):
        return {
            "experience": PublicExperienceSerializer(
                Experience.objects.filter(is_published=True).prefetch_related("technologies"), many=True
            ).data,
            "education": PublicEducationSerializer(Education.objects.filter(is_published=True), many=True).data,
            "certifications": PublicCertificationSerializer(
                Certification.objects.filter(is_published=True), many=True
            ).data,
        }


class AdminExperienceViewSet(AdminModelViewSet):
    queryset = Experience.objects.prefetch_related("technologies")
    serializer_class = AdminExperienceSerializer


class AdminEducationViewSet(AdminModelViewSet):
    queryset = Education.objects.all()
    serializer_class = AdminEducationSerializer


class AdminCertificationViewSet(AdminModelViewSet):
    queryset = Certification.objects.all()
    serializer_class = AdminCertificationSerializer
