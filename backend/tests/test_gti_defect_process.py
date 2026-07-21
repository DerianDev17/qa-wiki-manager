from app.models import GtiCertification, GtiTestCase, GtiDefect


def _create_cert(test_db, tipo="requerimiento_interno"):
    cert = GtiCertification(
        codigo_requerimiento="REQ-001",
        nombre="Certificacion QA",
        tipo=tipo,
        solicitante="Solicitante",
        responsable_funcional="Funcional",
        administrador_qa="Admin QA",
        tester_qa="Tester QA",
    )
    test_db.add(cert)
    test_db.commit()
    test_db.refresh(cert)
    return cert


def _create_case(test_db, cert_id, clasificacion="obligatorio"):
    case = GtiTestCase(
        certification_id=cert_id,
        identificador="CPVCAS-1",
        nombre="Caso de prueba",
        clasificacion=clasificacion,
    )
    test_db.add(case)
    test_db.commit()
    test_db.refresh(case)
    return case


def _create_defect(test_db, cert_id, case_id=None, estado="nuevo"):
    defect = GtiDefect(
        certification_id=cert_id,
        test_case_id=case_id,
        identificador="BUG-VCAS-001",
        descripcion="Resultado difiere de lo esperado",
        estado=estado,
        clasificacion="medio",
    )
    test_db.add(defect)
    test_db.commit()
    test_db.refresh(defect)
    return defect


def test_defect_cannot_skip_from_new_to_resolved(client, test_db):
    cert = _create_cert(test_db)
    defect = _create_defect(test_db, cert.id)

    response = client.put(
        f"/api/gti/defects/{defect.id}",
        json={
            "estado": "resuelto",
            "fecha_solucion": "2026-05-24",
            "detalle_solucion": "Fix aplicado",
        },
    )

    assert response.status_code == 400
    assert "Nuevo a En revision" in response.json()["detail"]


def test_pending_defect_requires_desirable_test_case(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id, clasificacion="obligatorio")
    defect = _create_defect(test_db, cert.id, case.id, estado="en_revision")

    response = client.put(f"/api/gti/defects/{defect.id}", json={"estado": "pendiente"})

    assert response.status_code == 400
    assert "Deseable" in response.json()["detail"]


def test_resolved_defect_requires_solution_details(client, test_db):
    cert = _create_cert(test_db)
    defect = _create_defect(test_db, cert.id, estado="en_revision")

    response = client.put(f"/api/gti/defects/{defect.id}", json={"estado": "resuelto"})

    assert response.status_code == 400
    assert "detalle de solucion" in response.json()["detail"]


def test_entity_certification_manages_defects_by_default(client, test_db):
    cert = _create_cert(test_db, tipo="solicitud_entidad")

    response = client.post(
        "/api/gti/defects",
        json={
            "certification_id": cert.id,
            "identificador": "BUG-VCAS-001",
            "descripcion": "Defecto de entidad",
        },
    )

    assert response.status_code == 201
    assert response.json()["certificationId"] == cert.id
    assert response.json()["estado"] == "nuevo"


def test_valid_defect_process_transitions(client, test_db):
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id, clasificacion="deseable")
    defect = _create_defect(test_db, cert.id, case.id)

    review = client.put(f"/api/gti/defects/{defect.id}", json={"estado": "en_revision"})
    assert review.status_code == 200
    assert review.json()["estado"] == "en_revision"

    resolved = client.put(
        f"/api/gti/defects/{defect.id}",
        json={
            "estado": "resuelto",
            "fecha_solucion": "2026-05-24",
            "detalle_solucion": "Se ajusto la validacion",
        },
    )
    assert resolved.status_code == 200
    assert resolved.json()["estado"] == "resuelto"

    closed = client.put(f"/api/gti/defects/{defect.id}", json={"estado": "cerrado"})
    assert closed.status_code == 200
    assert closed.json()["estado"] == "cerrado"
