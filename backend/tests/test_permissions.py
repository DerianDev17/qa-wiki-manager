import pytest

from app.models.user import User
from app.models.user_management import Role
from app.services.permissions import (
    PermissionService,
    get_required_permission,
    has_role_permission,
    require_permission,
    require_resource_permission,
)


def _user(*, permissions=None, rol="tester_qa", super_admin=False):
    role = None
    if permissions is not None:
        role = Role(name="custom", permissions=permissions)
    return User(
        username="tester",
        email="tester@example.com",
        password_hash="unused",
        nombre="Tester",
        rol=rol,
        activo=True,
        super_admin=super_admin,
        role=role,
    )


@pytest.mark.parametrize(
    ("permissions", "resource", "action", "expected"),
    [
        (["gti_case:read"], "gti_case", "read", True),
        (["gti_case:*"], "gti_case", "delete", True),
        (["*:*"], "users", "delete", True),
        (["gti_case:read"], "gti_case", "edit", False),
        (None, "gti_case", "read", False),
    ],
)
def test_permission_service_matches_exact_and_wildcard_permissions(
    permissions, resource, action, expected
):
    assert PermissionService.check_permission(
        _user(permissions=permissions), resource, action
    ) is expected


def test_super_admin_bypasses_role_permissions():
    assert PermissionService.check_permission(
        _user(permissions=[], super_admin=True), "users", "delete"
    )


def test_any_and_all_permission_helpers():
    user = _user(permissions=["gti_case:read", "reports:export"])

    assert PermissionService.check_any_permission(
        user, [("users", "delete"), ("reports", "export")]
    )
    assert not PermissionService.check_any_permission(user, [("users", "delete")])
    assert PermissionService.check_all_permissions(
        user, [("gti_case", "read"), ("reports", "export")]
    )
    assert not PermissionService.check_all_permissions(
        user, [("gti_case", "read"), ("reports", "delete")]
    )


@pytest.mark.asyncio
async def test_permission_decorators_preserve_calls_and_expose_metadata():
    @require_permission("reports", "export")
    async def export_report(value):
        return value * 2

    @require_resource_permission("gti_cert", "assign")
    async def assign_certification(value):
        return value + 1

    assert await export_report(3) == 6
    assert get_required_permission(export_report) == ("reports", "export")
    assert await assign_certification(3) == 4
    assert get_required_permission(assign_certification) == ("gti_cert", "assign")


def test_role_matrix_allows_configured_roles_and_super_admin():
    assert has_role_permission(_user(rol="administrador_qa"), "gti_cert", "edit")
    assert not has_role_permission(_user(rol="tester_qa"), "gti_cert", "edit")
    assert has_role_permission(
        _user(rol="tester_qa", super_admin=True), "roles", "delete"
    )


def test_role_matrix_wildcard_allows_every_role():
    assert has_role_permission(_user(rol="solicitante"), "notifications", "read")
    assert has_role_permission(_user(rol="tester_qa"), "notifications", "edit")
