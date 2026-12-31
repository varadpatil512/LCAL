"""Authentication and health check API views."""

from django.conf import settings
from django.db import connection
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    GoogleAuthSerializer,
    LoginSerializer,
    RegisterSerializer,
    user_to_dict,
)
from .throttles import (
    GoogleAuthThrottle,
    LoginThrottle,
    RefreshThrottle,
    RegisterThrottle,
)
from .tokens import (
    TokenError,
    clear_refresh_cookie,
    create_access_token,
    issue_refresh_token,
    revoke_refresh_token,
    rotate_refresh_token,
    set_refresh_cookie,
)


class HealthView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        try:
            connection.ensure_connection()
            return Response({'status': 'ok', 'database': 'connected'}, status=status.HTTP_200_OK)
        except Exception:
            return Response(
                {'status': 'degraded', 'database': 'unavailable'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({'csrfToken': get_token(request)}, status=status.HTTP_200_OK)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [RegisterThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = User.objects.create_user(
            email=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
            name=serializer.validated_data.get('name', ''),
            role=User.ROLE_MEMBER,
        )

        access_token = create_access_token(user)
        refresh_token = issue_refresh_token(user)

        response = Response(
            {'access': access_token, 'user': user_to_dict(user)},
            status=status.HTTP_201_CREATED,
        )
        set_refresh_cookie(response, refresh_token)
        return response


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [LoginThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'detail': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']

        user = User.objects.filter(email=email).first()
        if not user or not user.is_active or not user.check_password(password):
            return Response(
                {'detail': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        access_token = create_access_token(user)
        refresh_token = issue_refresh_token(user)

        response = Response(
            {'access': access_token, 'user': user_to_dict(user)},
            status=status.HTTP_200_OK,
        )
        set_refresh_cookie(response, refresh_token)
        return response


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [GoogleAuthThrottle]

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {'detail': 'Google Sign-In is not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        credential = serializer.validated_data['credential']

        try:
            idinfo = google_id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except Exception:
            return Response(
                {'detail': 'Invalid Google credential.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if idinfo.get('iss') not in ('accounts.google.com', 'https://accounts.google.com'):
            return Response(
                {'detail': 'Invalid Google token issuer.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if idinfo.get('aud') != settings.GOOGLE_CLIENT_ID:
            return Response(
                {'detail': 'Invalid Google token audience.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if idinfo.get('email_verified') is not True or not idinfo.get('email'):
            return Response(
                {'detail': 'Google account email is not verified.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        email = idinfo['email'].strip().lower()
        google_sub = idinfo.get('sub', '')
        name = (idinfo.get('name') or email.split('@')[0]).strip()[:120]

        user = User.objects.filter(email=email).first()
        if user:
            if not user.is_active:
                return Response(
                    {'detail': 'Account is disabled.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            if google_sub and not user.google_sub:
                user.google_sub = google_sub
                user.save(update_fields=['google_sub', 'updated_at'])
        else:
            user = User.objects.create_user(
                email=email,
                password=None,
                name=name,
                role=User.ROLE_MEMBER,
                google_sub=google_sub,
            )

        access_token = create_access_token(user)
        refresh_token = issue_refresh_token(user)

        response = Response(
            {'access': access_token, 'user': user_to_dict(user)},
            status=status.HTTP_200_OK,
        )
        set_refresh_cookie(response, refresh_token)
        return response


@method_decorator(csrf_protect, name='dispatch')
class RefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [RefreshThrottle]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        try:
            user, new_access, new_refresh = rotate_refresh_token(raw_refresh)
        except TokenError:
            response = Response(
                {'detail': 'Session expired or invalid.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            clear_refresh_cookie(response)
            return response

        response = Response(
            {'access': new_access, 'user': user_to_dict(user)},
            status=status.HTTP_200_OK,
        )
        set_refresh_cookie(response, new_refresh)
        return response


@method_decorator(csrf_protect, name='dispatch')
class LogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        revoke_refresh_token(raw_refresh)
        response = Response({'detail': 'Logged out.'}, status=status.HTTP_200_OK)
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'user': user_to_dict(request.user)}, status=status.HTTP_200_OK)
