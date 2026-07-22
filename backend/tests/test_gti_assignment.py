from uuid import uuid4

import pytest

from app.main import app
from app.models import GtiCertification, GtiDefect, GtiTestCase
from app.models.user import User
from app.routers.auth import get_current_active_user


def _create_user(test_db, *, rol="tester_qa", activo=True, super_admin=False, nombre=None):
    suffix = uuid4().hex[:8]
    user = User(
        username=f"assignment_{suffix}",
        email=f"assignment_{suffix}@test.local",
        password_hash="not-used",
        nombre=nombre or f"Usuario {suffix}",
        rol=rol,
        activo=activo,
        super_admin=super_admin,
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


def _create_certification(test_db, estado="pendiente_asignacion_qa"):
    cert = GtiCertification(
        codigo_requerimiento=f"REQ-ASIGNACION-{uuid4().hex[:8]}",
        nombre="Certificacion para asignar",
        tipo="requerimiento_interno",
        estado=estado,
    )
    test_db.add(cert)
    test_db.commit()
    test_db.refresh(cert)
    return cert


def _authenticate_as(user):
    app.dependency_overrides[get_current_active_user] = lambda: user


@pytest.fixture(autouse=True)
def authenticated_super_admin(test_db):
    admin = _create_user(
        test_db,
        rol="administrador_app",
        super_admin=True,
        nombre="Super Admin",
    )
    _authenticate_as(admin)
    yield admin


def test_list_assignable_testers_returns_active_testers_and_current_admin(client, test_db, authenticated_super_admin):
    active = _create_user(test_db, nombre="Daysi Plazas")
    _create_user(test_db, activo=False, nombre="Tester inactivo")
    _create_user(test_db, rol="responsable_funcional", nombre="Responsable funcional")

    response = client.get("/api/gti/assignable-testers")

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": authenticated_super_admin.id,
            "username": authenticated_super_admin.username,
            "nombre": "Super Admin",
            "email": authenticated_super_admin.email,
            "rol": "administrador_app",
            "isSelf": True,
        },
        {
            "id": active.id,
            "username": active.username,
            "nombre": "Daysi Plazas",
            "email": active.email,
            "rol": "tester_qa",
            "isSelf": False,
        }
    ]


def test_create_certification_assigns_selected_tester_atomically(client, test_db):
    tester = _create_user(test_db, nombre="Daysi Plazas")

    response = client.post(
        "/api/gti/certifications",
        json={
            "codigo_requerimiento": "REQ-CREATE-ASSIGN-001",
            "nombre": "Certificacion asignada desde creacion",
            "tipo": "requerimiento_interno",
            "estado": "nueva_solicitud",
            "tester_qa_id": tester.id,
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["testerQaId"] == tester.id
    assert body["testerQA"] == "Daysi Plazas"
    assert body["testerQaList"] == ["Daysi Plazas"]
    assert body["estado"] == "tester_qa_asignado"
    assert body["historialEstado"][-1]["fromStatus"] == "nueva_solicitud"
    assert body["historialEstado"][-1]["toStatus"] == "tester_qa_asignado"


def test_super_admin_can_assign_certification_to_self_on_creation(
    client,
    authenticated_super_admin,
):
    response = client.post(
        "/api/gti/certifications",
        json={
            "codigo_requerimiento": "REQ-SELF-ASSIGN-001",
            "nombre": "Certificacion autoasignada",
            "tipo": "requerimiento_interno",
            "tester_qa_id": authenticated_super_admin.id,
        },
    )

    assert response.status_code == 201
    assert response.json()["testerQaId"] == authenticated_super_admin.id
    assert response.json()["testerQA"] == "Super Admin"


def test_assign_tester_uses_user_identity_and_advances_pending_certification(client, test_db):
    tester = _create_user(test_db, nombre="Sandra Heredia")
    cert = _create_certification(test_db)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/assign-tester",
        json={"tester_user_id": tester.id},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["testerQA"] == "Sandra Heredia"
    assert body["testerQaId"] == tester.id
    assert body["testerQaList"] == ["Sandra Heredia"]
    assert body["estado"] == "tester_qa_asignado"
    assert body["historialEstado"][-1]["reason"] == "Tester QA asignado: Sandra Heredia (@%s)" % tester.username

    test_db.refresh(cert)
    assert cert.tester_qa_id == tester.id
    assert cert.tester_qa == "Sandra Heredia"


def test_admin_can_assign_multiple_testers_to_same_certification(client, test_db):
    first_tester = _create_user(test_db, nombre="Sandra Heredia")
    second_tester = _create_user(test_db, nombre="Daysi Plazas")
    cert = _create_certification(test_db)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/assign-tester",
        json={"tester_user_ids": [first_tester.id, second_tester.id]},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["testerQaId"] == first_tester.id
    assert body["testerQaIds"] == [first_tester.id, second_tester.id]
    assert body["testerQA"] == "Sandra Heredia"
    assert body["testerQaList"] == ["Sandra Heredia", "Daysi Plazas"]
    assert "Sandra Heredia" in body["historialEstado"][-1]["reason"]
    assert "Daysi Plazas" in body["historialEstado"][-1]["reason"]


def test_admin_can_assign_multiple_testers_while_creating_certification(client, test_db):
    first_tester = _create_user(test_db, nombre="Tester Uno")
    second_tester = _create_user(test_db, nombre="Tester Dos")

    response = client.post(
        "/api/gti/certifications",
        json={
            "codigo_requerimiento": "REQ-CREATE-MULTI-001",
            "nombre": "Certificacion con equipo QA",
            "tipo": "requerimiento_interno",
            "tester_qa_ids": [first_tester.id, second_tester.id],
        },
    )

    assert response.status_code == 201
    assert response.json()["testerQaIds"] == [first_tester.id, second_tester.id]
    assert response.json()["testerQaList"] == ["Tester Uno", "Tester Dos"]


def test_non_admin_only_lists_certifications_assigned_to_them(client, test_db):
    current_tester = _create_user(test_db, nombre="Tester actual")
    other_tester = _create_user(test_db, nombre="Tester externo")
    assigned = _create_certification(test_db)
    assigned.tester_qa_id = current_tester.id
    assigned.tester_qa_ids = [current_tester.id, other_tester.id]
    assigned.tester_qa = current_tester.nombre
    assigned.tester_qa_list = [current_tester.nombre, other_tester.nombre]
    hidden = _create_certification(test_db)
    hidden.tester_qa_id = other_tester.id
    hidden.tester_qa_ids = [other_tester.id]
    hidden.tester_qa = other_tester.nombre
    hidden.tester_qa_list = [other_tester.nombre]
    test_db.commit()
    _authenticate_as(current_tester)

    response = client.get("/api/gti/certifications")

    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [assigned.id]


def test_non_admin_cannot_access_unassigned_certification_or_related_items(client, test_db):
    current_tester = _create_user(test_db, nombre="Tester actual")
    other_tester = _create_user(test_db, nombre="Tester externo")
    hidden = _create_certification(test_db)
    hidden.tester_qa_id = other_tester.id
    hidden.tester_qa_ids = [other_tester.id]
    hidden.tester_qa = other_tester.nombre
    hidden.tester_qa_list = [other_tester.nombre]
    test_case = GtiTestCase(
        certification_id=hidden.id,
        identificador="CP-OCULTO-001",
        nombre="Caso oculto",
    )
    defect = GtiDefect(
        certification_id=hidden.id,
        identificador="DEF-OCULTO-001",
        descripcion="Defecto oculto",
    )
    test_db.add_all([test_case, defect])
    test_db.commit()
    _authenticate_as(current_tester)

    assert client.get(f"/api/gti/certifications/{hidden.id}").status_code == 404
    assert client.get("/api/gti/test-cases").json() == []
    assert client.get(f"/api/gti/test-cases/{test_case.id}").status_code == 404
    assert client.get("/api/gti/defects").json() == []
    assert client.get(f"/api/gti/defects/{defect.id}").status_code == 404


def test_admin_still_lists_all_certifications(client, test_db):
    _create_certification(test_db)
    _create_certification(test_db)

    response = client.get("/api/gti/certifications")

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_reassignment_preserves_an_in_progress_certification_status(client, test_db):
    tester = _create_user(test_db, nombre="Daysi Plazas")
    cert = _create_certification(test_db, estado="ejecucion_pruebas")

    response = client.post(
        f"/api/gti/certifications/{cert.id}/assign-tester",
        json={"tester_user_id": tester.id},
    )

    assert response.status_code == 200
    assert response.json()["estado"] == "ejecucion_pruebas"


@pytest.mark.parametrize(
    ("rol", "activo", "expected_detail"),
    [
        ("responsable_funcional", True, "El usuario seleccionado no tiene el rol Tester QA."),
        ("tester_qa", False, "El Tester QA seleccionado esta inactivo."),
    ],
)
def test_assignment_rejects_invalid_tester_accounts(client, test_db, rol, activo, expected_detail):
    tester = _create_user(test_db, rol=rol, activo=activo)
    cert = _create_certification(test_db)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/assign-tester",
        json={"tester_user_id": tester.id},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == expected_detail


def test_tester_cannot_assign_certifications(client, test_db):
    current_tester = _create_user(test_db, nombre="Tester actual")
    selected_tester = _create_user(test_db, nombre="Tester seleccionado")
    cert = _create_certification(test_db)
    _authenticate_as(current_tester)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/assign-tester",
        json={"tester_user_id": selected_tester.id},
    )

    assert response.status_code == 403
    assert "Super Admin" in response.json()["detail"]


def test_tester_cannot_change_assignment_through_generic_update(client, test_db):
    current_tester = _create_user(test_db, nombre="Tester actual")
    other_tester = _create_user(test_db, nombre="Tester externo")
    cert = _create_certification(test_db)
    cert.tester_qa_id = current_tester.id
    cert.tester_qa_ids = [current_tester.id]
    cert.tester_qa = current_tester.nombre
    cert.tester_qa_list = [current_tester.nombre]
    test_db.commit()
    _authenticate_as(current_tester)

    response = client.put(
        f"/api/gti/certifications/{cert.id}",
        json={
            "tester_qa_id": other_tester.id,
            "tester_qa_ids": [other_tester.id],
            "tester_qa": other_tester.nombre,
            "tester_qa_list": [other_tester.nombre],
        },
    )

    assert response.status_code == 403
    test_db.refresh(cert)
    assert cert.tester_qa_ids == [current_tester.id]
