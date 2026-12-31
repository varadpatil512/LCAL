"""
JWT issuance, SHA-256 refresh token hashing, rotation, revocation, and cookie helpers.
"""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone as dt_timezone

import jwt
from django.conf import settings
from django.utils import timezone

from .models import RefreshToken, User


class TokenError(Exception):
    """Raised when an access or refresh token is invalid, expired, or revoked."""


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()


def create_access_token(user: User) -> str:
    now = datetime.now(dt_timezone.utc)
    payload = {
        'sub': str(user.pk),
        'email': user.email,
        'role': user.role,
        'type': 'access',
        'iat': int(now.timestamp()),
        'exp': int((now + timedelta(seconds=settings.ACCESS_TOKEN_LIFETIME_SECONDS)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SIGNING_KEY, algorithm='HS256')


def decode_access_token(raw_token: str) -> dict:
    try:
        payload = jwt.decode(raw_token, settings.JWT_SIGNING_KEY, algorithms=['HS256'])
    except jwt.PyJWTError as exc:
        raise TokenError('Invalid or expired access token.') from exc

    if payload.get('type') != 'access' or not payload.get('sub'):
        raise TokenError('Invalid token type.')
    return payload


def issue_refresh_token(user: User) -> str:
    now = datetime.now(dt_timezone.utc)
    expires_at = now + timedelta(seconds=settings.REFRESH_TOKEN_LIFETIME_SECONDS)
    jti = secrets.token_hex(24)
    payload = {
        'sub': str(user.pk),
        'jti': jti,
        'type': 'refresh',
        'iat': int(now.timestamp()),
        'exp': int(expires_at.timestamp()),
    }
    raw_token = jwt.encode(payload, settings.JWT_SIGNING_KEY, algorithm='HS256')

    RefreshToken.objects.create(
        jti=jti,
        user_id=str(user.pk),
        token_hash=_hash_token(raw_token),
        expires_at=expires_at,
    )
    return raw_token


def rotate_refresh_token(raw_token: str) -> tuple[User, str, str]:
    if not raw_token:
        raise TokenError('Missing refresh token.')

    try:
        payload = jwt.decode(raw_token, settings.JWT_SIGNING_KEY, algorithms=['HS256'])
    except jwt.PyJWTError as exc:
        raise TokenError('Invalid or expired refresh token.') from exc

    if payload.get('type') != 'refresh' or not payload.get('sub'):
        raise TokenError('Invalid refresh token type.')

    token_hash = _hash_token(raw_token)
    record = RefreshToken.objects.filter(token_hash=token_hash).first()
    if not record:
        raise TokenError('Refresh token not recognized.')

    now = timezone.now()
    if record.revoked_at is not None:
        # Reuse detected: revoke all active sessions for this user.
        RefreshToken.objects.filter(user_id=record.user_id, revoked_at__isnull=True).update(revoked_at=now)
        raise TokenError('Refresh token has been revoked.')

    if record.expires_at <= now:
        record.revoked_at = now
        record.save(update_fields=['revoked_at'])
        raise TokenError('Refresh token expired.')

    user = User.objects.filter(pk=record.user_id, is_active=True).first()
    if not user:
        record.revoked_at = now
        record.save(update_fields=['revoked_at'])
        raise TokenError('User account is inactive or missing.')

    # Rotate: revoke current token and issue a fresh pair.
    record.revoked_at = now
    record.save(update_fields=['revoked_at'])

    new_refresh = issue_refresh_token(user)
    new_access = create_access_token(user)
    return user, new_access, new_refresh


def revoke_refresh_token(raw_token: str) -> None:
    if not raw_token:
        return
    token_hash = _hash_token(raw_token)
    RefreshToken.objects.filter(token_hash=token_hash, revoked_at__isnull=True).update(
        revoked_at=timezone.now()
    )


def set_refresh_cookie(response, raw_token: str) -> None:
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=raw_token,
        max_age=settings.REFRESH_TOKEN_LIFETIME_SECONDS,
        httponly=True,
        secure=not settings.DEBUG,
        samesite='None' if not settings.DEBUG else 'Lax',
        path='/api/auth/',
    )


def clear_refresh_cookie(response) -> None:
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        path='/api/auth/',
        samesite='None' if not settings.DEBUG else 'Lax',
    )
