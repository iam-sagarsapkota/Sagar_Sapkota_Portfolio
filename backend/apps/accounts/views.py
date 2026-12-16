"""Session + TOTP authentication for the dashboard SPA.

Flow: GET csrf → POST login (password; session is created but NOT OTP-verified)
→ POST 2fa/verify (TOTP; session becomes verified) → admin API is usable.
"""

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.sessions.backends.base import SessionBase
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.utils.module_loading import import_string
from django.views.decorators.csrf import ensure_csrf_cookie
from django_otp import devices_for_user
from django_otp import login as otp_login
from django_otp.plugins.otp_totp.models import TOTPDevice
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.audit import log_action
from apps.core.permissions import IsAuthenticatedPendingOTP, IsStaffWithOTP
from apps.core.throttles import AdminThrottle, LoginThrottle, OTPThrottle

from .models import UserSession
from .serializers import ChangePasswordSerializer, LoginSerializer, TokenSerializer, UserSessionSerializer


def _session_store(key: str) -> SessionBase:
    engine = import_string(f"{settings.SESSION_ENGINE}.SessionStore")
    return engine(session_key=key)


def _qr_data_uri(text: str) -> str:
    import base64
    import io

    import qrcode

    buf = io.BytesIO()
    qrcode.make(text, box_size=6, border=2).save(buf)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def _me(user) -> dict:
    if not user or not user.is_authenticated:
        return {"authenticated": False, "otp_verified": False, "username": None}
    return {
        "authenticated": True,
        "otp_verified": bool(getattr(user, "is_verified", lambda: False)()),
        "username": user.get_username(),
        "is_staff": user.is_staff,
    }


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class MeView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(_me(request.user))


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    def post(self, request):
        data = LoginSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        email = data.validated_data["email"]
        # The dashboard signs in by email. Resolve it to exactly one staff account;
        # an unknown or shared address still goes through authenticate() with the raw
        # email, so the password hash runs either way (no timing hint) and axes still
        # counts the failure against it.
        matches = list(
            get_user_model()
            .objects.filter(email__iexact=email, is_staff=True, is_active=True)
            .values_list(get_user_model().USERNAME_FIELD, flat=True)[:2]
        )
        user = authenticate(
            request=request._request,  # required by django-axes
            username=matches[0] if len(matches) == 1 else email,
            password=data.validated_data["password"],
        )
        if user is None or not user.is_active or not user.is_staff:
            # One generic message: never reveal whether the account exists.
            return Response(
                {"error": {"code": "invalid_credentials", "message": "Invalid email or password."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        login(request._request, user)  # rotates the session key
        has_device = any(True for _ in devices_for_user(user, confirmed=True))
        return Response({**_me(user), "otp_required": True, "has_device": has_device})


class VerifyOTPView(APIView):
    permission_classes = [IsAuthenticatedPendingOTP]
    throttle_classes = [OTPThrottle]

    def post(self, request):
        data = TokenSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        token = data.validated_data["token"]
        for device in devices_for_user(request.user, confirmed=True):
            if device.verify_is_allowed()[0] and device.verify_token(token):
                session = request._request.session
                old_key = session.session_key
                otp_login(request._request, device)
                session.cycle_key()  # new key once the session gains OTP privileges
                UserSession.objects.filter(session_key=old_key, user=request.user).update(
                    session_key=session.session_key
                )
                log_action(request, "otp_verified", request.user)
                return Response(_me(request.user))
        log_action(request, "otp_failed", request.user)
        return Response(
            {"error": {"code": "invalid_token", "message": "Invalid or expired code."}},
            status=status.HTTP_400_BAD_REQUEST,
        )


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request._request)
        return Response({"ok": True})


class ChangePasswordView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [OTPThrottle]

    def post(self, request):
        data = ChangePasswordSerializer(data=request.data, context={"request": request})
        data.is_valid(raise_exception=True)
        user = request.user
        user.set_password(data.validated_data["new_password"])
        user.save(update_fields=["password"])
        # Log out every session, including this one.
        for tracked in UserSession.objects.filter(user=user):
            _session_store(tracked.session_key).delete()
        UserSession.objects.filter(user=user).delete()
        log_action(request, "password_changed", user)
        logout(request._request)
        return Response({"ok": True, "logged_out": True})


class SessionListView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def get(self, request):
        sessions = UserSession.objects.filter(user=request.user)
        return Response(UserSessionSerializer(sessions, many=True, context={"request": request}).data)


class SessionRevokeView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def delete(self, request, pk: int):
        tracked = UserSession.objects.filter(user=request.user, pk=pk).first()
        if tracked is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        _session_store(tracked.session_key).delete()
        tracked.delete()
        log_action(request, "session_revoked", request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeviceListView(APIView):
    """List TOTP devices, or start enrolling a new one (unconfirmed until verified)."""

    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def get(self, request):
        devices = TOTPDevice.objects.filter(user=request.user)
        return Response([{"id": d.id, "name": d.name, "confirmed": d.confirmed} for d in devices])

    def post(self, request):
        name = str(request.data.get("name", "Authenticator"))[:64] or "Authenticator"
        TOTPDevice.objects.filter(user=request.user, confirmed=False).delete()
        device = TOTPDevice.objects.create(user=request.user, name=name, confirmed=False)
        log_action(request, "otp_device_started", request.user)
        # The secret is shown once, only to an already-verified staff session.
        return Response(
            {"id": device.id, "config_url": device.config_url, "qr_png": _qr_data_uri(device.config_url)},
            status=status.HTTP_201_CREATED,
        )


class DeviceConfirmView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [OTPThrottle]

    def post(self, request, pk: int):
        device = TOTPDevice.objects.filter(user=request.user, pk=pk, confirmed=False).first()
        if device is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        data = TokenSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        if not device.verify_token(data.validated_data["token"]):
            return Response(
                {"error": {"code": "invalid_token", "message": "Invalid code."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        device.confirmed = True
        device.save(update_fields=["confirmed"])
        log_action(request, "otp_device_added", request.user)
        return Response({"id": device.id, "name": device.name, "confirmed": True})


class DeviceDeleteView(APIView):
    permission_classes = [IsStaffWithOTP]
    throttle_classes = [AdminThrottle]

    def delete(self, request, pk: int):
        device = TOTPDevice.objects.filter(user=request.user, pk=pk).first()
        if device is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if device.confirmed and TOTPDevice.objects.filter(user=request.user, confirmed=True).count() <= 1:
            return Response(
                {"error": {"code": "last_device", "message": "You cannot remove your only 2FA device."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        device.delete()
        log_action(request, "otp_device_removed", request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
