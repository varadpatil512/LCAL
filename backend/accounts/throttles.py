"""Rate-limiting throttles for authentication endpoints."""

from rest_framework.throttling import AnonRateThrottle


class LoginThrottle(AnonRateThrottle):
    scope = 'auth_login'


class RegisterThrottle(AnonRateThrottle):
    scope = 'auth_register'


class GoogleAuthThrottle(AnonRateThrottle):
    scope = 'auth_google'


class RefreshThrottle(AnonRateThrottle):
    scope = 'auth_refresh'
