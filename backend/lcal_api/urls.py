"""URL configuration for LCAL API."""

from django.urls import path, include

urlpatterns = [
    path('api/', include('accounts.urls')),
]
