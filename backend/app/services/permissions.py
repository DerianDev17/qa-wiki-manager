from functools import wraps
from typing import Optional

from fastapi import HTTPException, status

from app.models.user import User
from app.models.user_management import RESOURCES, ACTIONS, Role


class PermissionService:
    @staticmethod
    def check_permission(user: User, resource: str, action: str) -> bool:
        if user.super_admin:
            return True

        role_perms = user.role.permissions if user.role else []
        for perm in role_perms:
            if perm == "*:*":
                return True
            if perm == f"{resource}:*":
                return True
            if perm == f"{resource}:{action}":
                return True

        return False

    @staticmethod
    def check_any_permission(user: User, permissions: list[tuple[str, str]]) -> bool:
        for resource, action in permissions:
            if PermissionService.check_permission(user, resource, action):
                return True
        return False

    @staticmethod
    def check_all_permissions(user: User, permissions: list[tuple[str, str]]) -> bool:
        for resource, action in permissions:
            if not PermissionService.check_permission(user, resource, action):
                return False
        return True


def require_permission(resource: str, action: str):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            return await func(*args, **kwargs)
        wrapper._required_permission = (resource, action)
        return wrapper
    return decorator


def get_required_permission(func) -> Optional[tuple[str, str]]:
    return getattr(func, "_required_permission", None)


PERMISSION_MATRIX = {
    "users": {
        "create": ["super_admin", "administrador_app"],
        "read": ["super_admin", "administrador_app"],
        "edit": ["super_admin", "administrador_app"],
        "delete": ["super_admin", "administrador_app"],
    },
    "roles": {
        "create": ["super_admin"],
        "read": ["super_admin", "administrador_app", "administrador_qa"],
        "edit": ["super_admin"],
        "delete": ["super_admin"],
    },
    "groups": {
        "create": ["super_admin", "administrador_app"],
        "read": ["super_admin", "administrador_app", "administrador_qa"],
        "edit": ["super_admin", "administrador_app"],
        "delete": ["super_admin", "administrador_app"],
    },
    "gti_cert": {
        "create": ["super_admin", "administrador_qa", "solicitante"],
        "read": ["super_admin", "administrador_qa", "tester_qa", "responsable_funcional", "solicitante", "seguridad_informacion", "gerente_produccion", "administrador_app"],
        "edit": ["super_admin", "administrador_qa"],
        "delete": ["super_admin", "administrador_qa"],
        "assign": ["super_admin", "administrador_qa"],
    },
    "gti_case": {
        "create": ["super_admin", "administrador_qa", "tester_qa"],
        "read": ["super_admin", "administrador_qa", "tester_qa", "responsable_funcional"],
        "edit": ["super_admin", "administrador_qa", "tester_qa"],
        "delete": ["super_admin", "administrador_qa"],
    },
    "gti_defect": {
        "create": ["super_admin", "administrador_qa", "tester_qa"],
        "read": ["super_admin", "administrador_qa", "tester_qa", "responsable_funcional"],
        "edit": ["super_admin", "administrador_qa", "tester_qa"],
        "delete": ["super_admin", "administrador_qa"],
    },
    "reports": {
        "read": ["super_admin", "administrador_qa", "tester_qa", "responsable_funcional", "gerente_produccion", "administrador_app"],
        "export": ["super_admin", "administrador_qa", "gerente_produccion"],
    },
    "notifications": {
        "read": ["*"],
        "edit": ["*"],
    },
}


def has_role_permission(user: User, resource: str, action: str) -> bool:
    if user.super_admin:
        return True

    allowed_roles = PERMISSION_MATRIX.get(resource, {}).get(action, [])
    return "*" in allowed_roles or user.rol in allowed_roles


def require_resource_permission(resource: str, action: str):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            return await func(*args, **kwargs)
        wrapper._required_permission = (resource, action)
        return wrapper
    return decorator
