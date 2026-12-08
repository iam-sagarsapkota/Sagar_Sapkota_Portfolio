from apps.core.public import PublicAPIView
from apps.core.viewsets import AdminModelViewSet

from .models import Testimonial
from .serializers import AdminTestimonialSerializer, PublicTestimonialSerializer


class PublicTestimonialsView(PublicAPIView):
    cache_key = "testimonials"

    def build(self, request, **kwargs):
        return PublicTestimonialSerializer(Testimonial.objects.filter(is_published=True), many=True).data


class AdminTestimonialViewSet(AdminModelViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = AdminTestimonialSerializer
