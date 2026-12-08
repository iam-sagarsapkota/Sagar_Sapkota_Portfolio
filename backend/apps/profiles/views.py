from apps.core.viewsets import AdminModelViewSet, SingletonAdminViewSet

from .models import Profile, SocialLink
from .serializers import AdminProfileSerializer, AdminSocialLinkSerializer


class AdminProfileViewSet(SingletonAdminViewSet):
    model = Profile
    serializer_class = AdminProfileSerializer


class AdminSocialLinkViewSet(AdminModelViewSet):
    queryset = SocialLink.objects.all()
    serializer_class = AdminSocialLinkSerializer
