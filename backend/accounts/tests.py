"""Unit tests for LCAL auth tokens, permissions, and endpoints (no live Atlas DB required)."""

from types import SimpleNamespace
from unittest.mock import patch

from django.conf import settings
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient

from accounts.permissions import require_role
from accounts.tokens import TokenError, create_access_token, decode_access_token


class TokenUnitTests(SimpleTestCase):
    def test_access_token_round_trip(self):
        fake_user = SimpleNamespace(pk='677400000000000000000001', email='a@example.com', role='member')
        token = create_access_token(fake_user)
        payload = decode_access_token(token)
        self.assertEqual(payload['sub'], '677400000000000000000001')
        self.assertEqual(payload['email'], 'a@example.com')
        self.assertEqual(payload['role'], 'member')
        self.assertEqual(payload['type'], 'access')

    def test_invalid_access_token_raises(self):
        with self.assertRaises(TokenError):
            decode_access_token('not.a.valid.jwt')


class PermissionUnitTests(SimpleTestCase):
    def test_require_role(self):
        perm = require_role('admin')()
        member_req = SimpleNamespace(user=SimpleNamespace(is_authenticated=True, role='member'))
        admin_req = SimpleNamespace(user=SimpleNamespace(is_authenticated=True, role='admin'))
        anon_req = SimpleNamespace(user=SimpleNamespace(is_authenticated=False))

        self.assertFalse(perm.has_permission(member_req, None))
        self.assertTrue(perm.has_permission(admin_req, None))
        self.assertFalse(perm.has_permission(anon_req, None))


class GoogleConfigEndpointTests(SimpleTestCase):
    @override_settings(GOOGLE_CLIENT_ID='')
    def test_google_endpoint_returns_503_when_not_configured(self):
        client = APIClient()
        res = client.post('/api/auth/google', {'credential': 'abc'}, format='json')
        self.assertEqual(res.status_code, 503)
        self.assertIn('not configured', res.json()['detail'].lower())

    @override_settings(GOOGLE_CLIENT_ID='test-client-id.apps.googleusercontent.com')
    @patch('accounts.views.google_id_token.verify_oauth2_token', side_effect=ValueError('bad token'))
    def test_google_endpoint_rejects_invalid_token(self, _mock_verify):
        client = APIClient()
        res = client.post('/api/auth/google', {'credential': 'bad-token'}, format='json')
        self.assertEqual(res.status_code, 401)
