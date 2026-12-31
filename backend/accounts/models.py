"""
Custom User and hashed RefreshToken models for MongoDB Atlas via django-mongodb-backend.
"""

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    """Manager for email-based User accounts."""

    def create_user(self, email, password=None, name='', role='member', **extra_fields):
        if not email:
            raise ValueError('Email is required.')
        normalized_email = self.normalize_email(email).strip().lower()
        display_name = (name or normalized_email.split('@')[0]).strip()
        user = self.model(
            email=normalized_email,
            name=display_name,
            role=role,
            **extra_fields,
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, name='', **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(
            email=email,
            password=password,
            name=name or 'LCAL Admin',
            role='admin',
            **extra_fields,
        )


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_MEMBER = 'member'
    ROLE_ADMIN = 'admin'
    ROLE_CHOICES = [
        (ROLE_MEMBER, 'Member'),
        (ROLE_ADMIN, 'Admin'),
    ]

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=120)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_MEMBER)
    google_sub = models.CharField(max_length=128, blank=True, default='')
    member_since = models.CharField(max_length=40, default='Season 3')
    rating = models.IntegerField(default=1500)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name']

    class Meta:
        db_table = 'users'

    def __str__(self):
        return self.email


class RefreshToken(models.Model):
    """
    Dedicated collection for SHA-256 hashed refresh tokens.
    Avoids simplejwt's token_blacklist relational FK assumptions on MongoDB.
    """

    jti = models.CharField(max_length=64, unique=True)
    user_id = models.CharField(max_length=64, db_index=True)
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'refresh_tokens'
