"""Role-based authorization helpers (e.g., require_role('admin'))."""

from rest_framework.permissions import BasePermission


def require_role(*allowed_roles: str):
    """
    Return a DRF permission class enforcing that request.user.role is in allowed_roles.
    Usage: permission_classes = [IsAuthenticated, require_role('admin')]
    """

    class RolePermission(BasePermission):
        message = 'You do not have permission to perform this action.'

        def has_permission(self, request, view):
            user = getattr(request, 'user', None)
            if not user or not user.is_authenticated:
                return False
            return getattr(user, 'role', None) in allowed_roles

    RolePermission.__name__ = f"RequireRole_{'_'.join(allowed_roles)}"
    return RolePermission
