"""DRF JWT Bearer authentication backend."""

from rest_framework import authentication, exceptions

from .models import User
from .tokens import TokenError, decode_access_token


class JWTAuthentication(authentication.BaseAuthentication):
    keyword = 'Bearer'

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).decode('utf-8')
        if not header:
            return None

        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != self.keyword.lower():
            raise exceptions.AuthenticationFailed('Invalid authorization header.')

        try:
            payload = decode_access_token(parts[1])
        except TokenError as exc:
            raise exceptions.AuthenticationFailed(str(exc)) from exc

        user = User.objects.filter(pk=payload['sub'], is_active=True).first()
        if not user:
            raise exceptions.AuthenticationFailed('User not found or inactive.')

        return (user, payload)

    def authenticate_header(self, request):
        return self.keyword
