"""Serializers and safe user projection for LCAL authentication."""

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User


def user_to_dict(user: User) -> dict:
    return {
        'id': str(user.pk),
        'email': user.email,
        'name': user.name,
        'role': user.role,
        'member_since': user.member_since,
        'rating': user.rating,
    }


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('Unable to register with this email.')
        return normalized

    def validate(self, attrs):
        temp_user = User(
            email=attrs.get('email', ''),
            name=(attrs.get('name') or '').strip(),
        )
        try:
            validate_password(attrs['password'], user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)}) from exc
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class GoogleAuthSerializer(serializers.Serializer):
    credential = serializers.CharField(write_only=True)
