"""URL routes for /api/health and /api/auth/*."""

from django.urls import path

from .views import (
    CsrfView,
    GoogleAuthView,
    HealthView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
    RefreshView,
)

urlpatterns = [
    path('health', HealthView.as_view(), name='api-health'),
    path('auth/csrf', CsrfView.as_view(), name='auth-csrf'),
    path('auth/register', RegisterView.as_view(), name='auth-register'),
    path('auth/login', LoginView.as_view(), name='auth-login'),
    path('auth/google', GoogleAuthView.as_view(), name='auth-google'),
    path('auth/refresh', RefreshView.as_view(), name='auth-refresh'),
    path('auth/logout', LogoutView.as_view(), name='auth-logout'),
    path('auth/me', MeView.as_view(), name='auth-me'),
]
