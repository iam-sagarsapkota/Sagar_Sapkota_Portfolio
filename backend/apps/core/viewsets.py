"""Base classes for the dashboard (admin) API."""

from django.db import transaction
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .audit import diff, log_action, snapshot
from .cache import bump_public_version
from .permissions import IsStaffWithOTP
from .throttles import AdminThrottle


class ReorderSerializer(serializers.Serializer):
    ids = serializers.ListField(child=serializers.IntegerField(min_value=1), max_length=500)


class AdminModelViewSet(viewsets.ModelViewSet):
    """CRUD + audit log + cache invalidation + drag-and-drop reorder."""

    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(self.request, "create", instance, snapshot(instance))
        bump_public_version()

    def perform_update(self, serializer):
        before = snapshot(serializer.instance)
        instance = serializer.save()
        log_action(self.request, "update", instance, diff(before, snapshot(instance)))
        bump_public_version()

    def perform_destroy(self, instance):
        log_action(self.request, "delete", instance, snapshot(instance))
        instance.delete()
        bump_public_version()

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        model = self.get_queryset().model
        if not any(f.name == "order" for f in model._meta.fields):
            return Response(status=status.HTTP_404_NOT_FOUND)
        payload = ReorderSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        ids = payload.validated_data["ids"]
        with transaction.atomic():
            for position, pk in enumerate(ids):
                model.objects.filter(pk=pk).update(order=position)
        log_action(request, "reorder", model=model._meta.label, changes={"ids": ids})
        bump_public_version()
        return Response({"ok": True})


class SingletonAdminViewSet(viewsets.GenericViewSet):
    """GET / PATCH a singleton (SiteSettings, Profile) at the collection URL."""

    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]
    model = None

    def get_object(self):
        return self.model.load()

    def list(self, request):
        return Response(self.get_serializer(self.get_object()).data)

    def partial_update_singleton(self, request):
        instance = self.get_object()
        before = snapshot(instance)
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        log_action(request, "update", instance, diff(before, snapshot(instance)))
        bump_public_version()
        return Response(self.get_serializer(instance).data)
