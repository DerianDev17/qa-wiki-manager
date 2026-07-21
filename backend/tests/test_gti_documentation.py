import base64
from pathlib import Path
from uuid import uuid4

from docx import Document

from app.main import app
from app.models import GtiCertification, GtiTestCase
from app.models.user import User
from app.routers.auth import get_current_active_user


def _create_user(test_db):
    suffix = uuid4().hex[:8]
    user = User(
        username=f"doc_admin_{suffix}",
        email=f"doc_admin_{suffix}@test.local",
        password_hash="not-used",
        nombre="Admin QA",
        rol="administrador_qa",
        activo=True,
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    app.dependency_overrides[get_current_active_user] = lambda: user
    return user


def _create_cert(test_db, estado="certificada"):
    cert = GtiCertification(
        codigo_requerimiento="ATM-BNRED",
        nombre="ATM BANRED",
        tipo="requerimiento_interno",
        solicitante="Operaciones",
        responsable_funcional="Funcional QA",
        administrador_qa="Admin QA",
        tester_qa="Tester Uno",
        estado=estado,
        fecha_real_inicio="2026-05-10",
    )
    test_db.add(cert)
    test_db.commit()
    test_db.refresh(cert)
    return cert


def _create_case(test_db, cert_id, identificador="CP-ATM-BNRED-001"):
    case = GtiTestCase(
        certification_id=cert_id,
        identificador=identificador,
        nombre="Consulta saldo",
        estado="completo",
        request="<req>saldo</req>",
        response="<resp>ok</resp>",
        observaciones="Ejecucion correcta",
    )
    test_db.add(case)
    test_db.commit()
    test_db.refresh(case)
    return case


def _create_template(path: Path):
    doc = Document()
    doc.add_paragraph("Proyecto {{PROYECTO}}")
    doc.add_paragraph("Caso {{CASE_ID}}")
    doc.add_paragraph("Titulo {{TITULO}}")
    doc.add_paragraph("REQ {{REQ_XML}}")
    doc.add_paragraph("RESP {{RESP_XML}}")
    doc.add_paragraph("Obs {{OBSERVACIONES}}")
    doc.save(path)


def test_lists_only_completed_certifications(client, test_db):
    _create_user(test_db)
    finished = _create_cert(test_db, estado="certificada")
    _create_cert(test_db, estado="ejecucion_pruebas")

    response = client.get("/api/gti/documentation/certifications/completed")

    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body] == [finished.id]
    assert body[0]["nombre"] == "ATM BANRED"


def test_preview_matches_case_evidence_from_folder(client, test_db, temp_dir):
    _create_user(test_db)
    cert = _create_cert(test_db)
    case = _create_case(test_db, cert.id)
    evidence = temp_dir / "CP-ATM-BNRED-001.docx"
    evidence.write_bytes(b"evidence-placeholder")

    response = client.post(
        "/api/gti/documentation/preview",
        json={"certification_id": cert.id, "evidence_root": str(temp_dir)},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["certification"]["id"] == cert.id
    assert body["summary"]["total_cases"] == 1
    assert body["summary"]["cases_with_evidence"] == 1
    assert body["summary"]["cases_missing_evidence"] == 0
    assert body["cases"][0]["test_case_id"] == case.id
    assert body["cases"][0]["evidence_files"][0]["name"] == "CP-ATM-BNRED-001.docx"


def test_generate_creates_docx_from_template(client, test_db, temp_dir, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "OUTPUT_DIR", temp_dir / "output")
    _create_user(test_db)
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id)
    template_path = temp_dir / "plantilla.docx"
    _create_template(template_path)

    response = client.post(
        "/api/gti/documentation/generate",
        json={
            "certification_id": cert.id,
            "evidence_root": str(temp_dir),
            "template_path": str(template_path),
            "include_cases_without_evidence": True,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["summary"]["generated"] == 1
    assert body["summary"]["errors"] == 0
    assert body["zip_file"]["filename"] == "ATM BANRED_evidencias.zip"
    output_path = Path(body["files"][0]["path"])
    assert output_path.exists()
    generated = Document(output_path)
    text = "\n".join(p.text for p in generated.paragraphs)
    assert "Proyecto ATM BANRED" in text
    assert "Caso CP-ATM-BNRED-001" in text
    assert "REQ <req>saldo</req>" in text


def test_generate_uses_included_project_template_when_assets_setting_has_no_template(
    client,
    test_db,
    temp_dir,
    monkeypatch,
):
    from app.config import settings

    monkeypatch.setattr(settings, "OUTPUT_DIR", temp_dir / "output")
    monkeypatch.setattr(settings, "ASSETS_DIR", temp_dir / "empty-assets")
    _create_user(test_db)
    cert = _create_cert(test_db)
    _create_case(test_db, cert.id)
    evidence_root = temp_dir / "evidence"
    evidence_root.mkdir()
    png_data = base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlGQ2sAAAAASUVORK5CYII="
    )
    (evidence_root / "CP-ATM-BNRED-001.png").write_bytes(png_data)

    response = client.post(
        "/api/gti/documentation/generate",
        json={
            "certification_id": cert.id,
            "evidence_root": str(evidence_root),
            "include_cases_without_evidence": True,
        },
    )

    assert response.status_code == 200
    output_path = Path(response.json()["files"][0]["path"])
    generated = Document(output_path)
    document_text = "\n".join(
        [paragraph.text for paragraph in generated.paragraphs]
        + [cell.text for table in generated.tables for row in table.rows for cell in row.cells]
    )
    assert "Información del Proyecto" in document_text
    assert "CP-ATM-BNRED-001" in document_text
    assert "<req>saldo</req>" in document_text
    assert "<resp>ok</resp>" in document_text
    assert "Ejecucion correcta" in document_text
    assert "{{CASE_ID}}" not in document_text
    image_cell = next(
        cell
        for table in generated.tables
        for row in table.rows
        for cell in row.cells
        if cell.paragraphs and cell.paragraphs[0].text.startswith("imagen de Prueba")
    )
    assert image_cell._tc.xpath(".//w:drawing")
