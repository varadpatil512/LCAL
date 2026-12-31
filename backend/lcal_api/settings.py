"""
Django settings for LCAL API (MongoDB Atlas + DRF + JWT).
"""

import os
from pathlib import Path
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv
import django_mongodb_backend

BASE_DIR = Path(__file__).resolve().parent.parent

# Load backend/.env if present (never commit .env)
load_dotenv(BASE_DIR / '.env')


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in ('1', 'true', 'yes', 'on')


DEBUG = _env_bool('DJANGO_DEBUG', default=False)

SECRET_KEY = os.environ.get('SECRET_KEY', '').strip()
JWT_SIGNING_KEY = os.environ.get('JWT_SIGNING_KEY', '').strip()
MONGODB_URI = os.environ.get('MONGODB_URI', '').strip()
DB_NAME = os.environ.get('DB_NAME', 'lcal').strip() or 'lcal'
CLIENT_ORIGIN = os.environ.get('CLIENT_ORIGIN', '').strip()
GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '').strip()

if not DEBUG:
    missing = [
        name
        for name, val in (
            ('SECRET_KEY', SECRET_KEY),
            ('JWT_SIGNING_KEY', JWT_SIGNING_KEY),
            ('MONGODB_URI', MONGODB_URI),
            ('CLIENT_ORIGIN', CLIENT_ORIGIN),
        )
        if not val or val.startswith('replace-with-')
    ]
    if missing:
        raise ImproperlyConfigured(
            f"Missing required production environment variables: {', '.join(missing)}"
        )
else:
    if not SECRET_KEY:
        SECRET_KEY = 'dev-insecure-django-key-change-in-env'
    if not JWT_SIGNING_KEY:
        JWT_SIGNING_KEY = 'dev-insecure-jwt-key-change-in-env'
    if not CLIENT_ORIGIN:
        CLIENT_ORIGIN = 'http://localhost:5173'

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
    if h.strip()
]

INSTALLED_APPS = [
    'lcal_api.apps.MongoAuthConfig',
    'lcal_api.apps.MongoContentTypesConfig',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'accounts',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'lcal_api.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'lcal_api.wsgi.application'
ASGI_APPLICATION = 'lcal_api.asgi.application'

# Database: official django-mongodb-backend
_effective_uri = MONGODB_URI or 'mongodb://localhost:27017'
DATABASES = {
    'default': django_mongodb_backend.parse_uri(_effective_uri, db_name=DB_NAME),
}

DEFAULT_AUTO_FIELD = 'django_mongodb_backend.fields.ObjectIdAutoField'

MIGRATION_MODULES = {
    'auth': 'lcal_api.mongo_migrations.auth',
    'contenttypes': 'lcal_api.mongo_migrations.contenttypes',
}

AUTH_USER_MODEL = 'accounts.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True
STATIC_URL = 'static/'

# CORS & CSRF restricted to CLIENT_ORIGIN
CORS_ALLOWED_ORIGINS = [o.strip() for o in CLIENT_ORIGIN.split(',') if o.strip()]
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = [o.strip() for o in CLIENT_ORIGIN.split(',') if o.strip()]

CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SAMESITE = 'None' if not DEBUG else 'Lax'
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_SAMESITE = 'None' if not DEBUG else 'Lax'

# JWT settings
ACCESS_TOKEN_LIFETIME_SECONDS = 15 * 60
REFRESH_TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60
REFRESH_COOKIE_NAME = 'lcal_refresh_token'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'accounts.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'auth_login': '10/minute',
        'auth_register': '5/minute',
        'auth_google': '10/minute',
        'auth_refresh': '30/minute',
    },
}

if not DEBUG:
    SECURE_SSL_REDIRECT = _env_bool('SECURE_SSL_REDIRECT', default=True)
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
