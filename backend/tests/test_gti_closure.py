from uuid import uuid4

import pytest

from app.main import app
from app.models import GtiCertification, GtiDefect, GtiTestCase
from app.models.user import User
from app.routers.auth import get_current_active_user


def _docs(completed=True):
    return [
        {
            "id": "requerimiento_funcional",
            "label": "Requerimiento funcional",
            "completed": completed,
            "optional": False,
            "justificacion": "",
        }
    ]


def _create_cert(test_db, estado="pendiente_cierre", documentacion=None):
    cert = GtiCertification(
        codigo_requerimiento="REQ-CLOSE-001",
        nombre="Certificacion lista para cierre",
        tipo="requerimiento_interno",
        solicitante="Solicitante",
        responsable_funcional="Funcional",
        administrador_qa="Admin QA",
        tester_qa="Tester QA",
        estado=estado,
        documentacion=_docs(True) if documentacion is None else documentacion,
    )
    test_db.add(cert)
    test_db.commit()
    test_db.refresh(cert)
    return cert


def _create_case(test_db, cert_id, estado="completo", clasificacion="obligatorio"):
    case = GtiTestCase(
        certification_id=cert_id,
        identificador="CP-CLOSE-001",
        nombre="Caso cierre",
        estado=estado,
        clasificacion=clasificacion,
    )
    test_db.add(case)
    test_db.commit()
    test_db.refresh(case)
    return case


def _create_defect(test_db, cert_id, case_id=None, estado="cerrado"):
    defect = GtiDefect(
        certification_id=cert_id,
        test_case_id=case_id,
        identificador="BUG-CLOSE-001",
        descripcion="Defecto cierre",
        estado=estado,
        clasificacion="medio",
    )
    test_db.add(defect)
    test_db.commit()
    test_db.refresh(defect)
    return defect


def _create_user(test_db, rol="tester_qa", super_admin=False):
    suffix = uuid4().hex[:8]
    user = User(
        username=f"{rol}_{'super' if super_admin else 'user'}_{suffix}",
        email=f"{rol}_{'super' if super_admin else 'user'}_{suffix}@test.local",
        password_hash="not-used",
        nombre="Usuario Prueba",
        rol=rol,
        activo=True,
        super_admin=super_admin,
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


def _authenticate_as(user):
    app.dependency_overrides[get_current_active_user] = lambda: user


@pytest.fixture(autouse=True)
def authenticated_admin(test_db):
    admin = _create_user(test_db, rol="administrador_qa")
    _authenticate_as(admin)
    yield


def test_closure_readiness_requires_test_cases(client, test_db):
    cert = _create_cert(test_db)

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is False
    assert body["recommendedOutcome"] == "pendiente"
    assert any("caso de prueba" in blocker for blocker in body["blockers"])


def test_closure_readiness_requires_required_documentation(client, test_db):
    cert = _create_cert(test_db, documentacion=_docs(False))
    _create_case(test_db, cert.id)

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is False
    assert any("documentacion obligatoria" in blocker for blocker in body["blockers"])


def test_closure_readiness_rejects_failed_required_case(client, test_db):
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id, estado="fallido", clasificacion="obligatorio")

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is False
    assert any("obligatorio" in blocker for blocker in body["blockers"])


def test_closure_readiness_rejects_open_defect(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id)
    _create_defect(test_db, cert.id, case.id, estado="nuevo")

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is False
    assert any("defecto abierto" in blocker for blocker in body["blockers"])


def test_closure_readiness_rejects_pending_defect_on_required_case(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id, clasificacion="obligatorio")
    _create_defect(test_db, cert.id, case.id, estado="pendiente")

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is False
    assert any("Pendiente" in blocker and "obligatorio" in blocker for blocker in body["blockers"])


def test_closure_readiness_allows_pending_defect_on_desirable_case_with_warning(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id, clasificacion="deseable")
    _create_defect(test_db, cert.id, case.id, estado="pendiente")

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is True
    assert body["recommendedOutcome"] == "certificada"
    assert any("deseable" in warning for warning in body["warnings"])


def test_closure_readiness_ready_when_cases_complete_and_defects_closed(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id)
    _create_defect(test_db, cert.id, case.id, estado="cerrado")

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is True
    assert body["blockers"] == []
    assert body["recommendedOutcome"] == "certificada"


def test_closure_readiness_allows_closing_from_qa_environment_validation(client, test_db):
    cert = _create_cert(test_db, estado="validando_ambiente_qa")
    _create_case(test_db, cert.id)

    response = client.get(f"/api/gti/certifications/{cert.id}/closure-readiness")

    assert response.status_code == 200
    body = response.json()
    assert body["ready"] is True
    assert body["blockers"] == []


def test_tester_cannot_close_ready_certification(client, test_db):
    tester = _create_user(test_db, rol="tester_qa")
    _authenticate_as(tester)
    cert = _create_cert(test_db, estado="validando_ambiente_qa")
    _create_case(test_db, cert.id)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/close",
        json={"outcome": "certificada", "observation": "Cierre listo", "closedBy": tester.nombre},
    )

    assert response.status_code == 403
    assert "Admin QA" in response.json()["detail"]


def test_admin_qa_can_close_ready_certification_from_qa_environment_validation(client, test_db):
    admin = _create_user(test_db, rol="administrador_qa")
    _authenticate_as(admin)
    cert = _create_cert(test_db, estado="validando_ambiente_qa")
    _create_case(test_db, cert.id)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/close",
        json={"outcome": "certificada", "observation": "Validado completo", "closedBy": admin.nombre},
    )

    assert response.status_code == 200
    assert response.json()["estado"] == "certificada"


def test_close_not_certified_requires_observation(client, test_db):
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/close",
        json={"outcome": "no_certificada", "observation": ""},
    )

    assert response.status_code == 400
    assert "observacion" in response.json()["detail"]


def test_backend_rejects_invalid_certified_close(client, test_db):
    cert = _create_cert(test_db)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/close",
        json={"outcome": "certificada", "observation": "Intento invalido"},
    )

    assert response.status_code == 400
    detail = response.json()["detail"]
    assert "blockers" in detail
    assert any("caso de prueba" in blocker for blocker in detail["blockers"])


def test_backend_rejects_direct_final_status_update(client, test_db):
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id)

    response = client.put(f"/api/gti/certifications/{cert.id}", json={"estado": "certificada"})

    assert response.status_code == 400
    assert "endpoint de cierre" in response.json()["detail"]


def test_unassigned_tester_cannot_access_final_certification(client, test_db):
    tester = _create_user(test_db, rol="tester_qa")
    _authenticate_as(tester)
    cert = _create_cert(test_db, estado="certificada")

    response = client.put(f"/api/gti/certifications/{cert.id}", json={"estado": "pendiente_cierre"})

    assert response.status_code == 404
    assert response.json()["detail"] == "GTI Certification not found"


def test_admin_qa_can_reopen_final_certification(client, test_db):
    admin = _create_user(test_db, rol="administrador_qa")
    _authenticate_as(admin)
    cert = _create_cert(test_db, estado="certificada")

    response = client.put(f"/api/gti/certifications/{cert.id}", json={"estado": "pendiente_cierre"})

    assert response.status_code == 200
    assert response.json()["estado"] == "pendiente_cierre"


def test_close_ready_certification_updates_status_and_history(client, test_db):
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id)

    response = client.post(
        f"/api/gti/certifications/{cert.id}/close",
        json={"outcome": "certificada", "observation": "Cierre aprobado", "closedBy": "Admin QA"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["estado"] == "certificada"
    assert body["fechaRealFin"]
    assert body["historialEstado"][-1]["toStatus"] == "certificada"
