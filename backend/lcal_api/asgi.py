"""ASGI config for LCAL API."""

import os
from django.core.asgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'lcal_api.settings')
application = get_wsgi_application()
