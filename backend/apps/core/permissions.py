from rest_framework.permissions import BasePermission


class IsStaffWithOTP(BasePermission):
    """IsAuthenticated + IsAdminUser + IsOTPVerified in one check (deny by default)."""

    message = "Staff login with verified two-factor authentication is required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not (user and user.is_authenticated and user.is_active and user.is_staff):
            return False
        is_verified = getattr(user, "is_verified", None)
        return bool(is_verified and is_verified())


class IsAuthenticatedPendingOTP(BasePermission):
    """Password step done; used only by the 2FA-verify endpoint."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.is_staff)
