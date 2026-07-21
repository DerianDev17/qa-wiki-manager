import base64
import json
from io import BytesIO
from zipfile import ZipFile

from docx import Document

from app.config import settings
from app.main import app
from app.models import GtiCertification, GtiDefect, GtiTestCase
from app.models.user import User
from app.routers.auth import get_current_active_user


def test_export_package_contains_complete_snapshot_without_changing_certification(
    client,
    test_db,
    temp_dir,
    monkeypatch,
):
    monkeypatch.setattr(settings, "OUTPUT_DIR", temp_dir)
    assets_dir = temp_dir / "assets"
    assets_dir.mkdir()
    template = Document()
    template.add_paragraph("Caso {{CASE_ID}}")
    template.add_paragraph("Titulo {{TITULO}}")
    template.add_paragraph("REQ {{REQ_XML}}")
    template.add_paragraph("RESP {{RESP_XML}}")
    template.add_paragraph("Obs {{OBSERVACIONES}}")
    template.save(assets_dir / "plantilla.docx")
    monkeypatch.setattr(settings, "ASSETS_DIR", assets_dir)
    current_user = User(
        username="export_admin",
        email="export_admin@test.local",
        password_hash="not-used",
        nombre="Admin exportacion",
        rol="administrador_qa",
        activo=True,
    )
    test_db.add(current_user)
    test_db.commit()
    app.dependency_overrides[get_current_active_user] = lambda: current_user

    cert = GtiCertification(
        codigo_requerimiento="REQ-EXPORT-001",
        nombre="Certificación completa",
        tipo="requerimiento_interno",
        estado="pendiente_cierre",
        solicitante="Operaciones",
        responsable_funcional="Responsable QA",
        documentacion=[{"id": "for2", "label": "Guion", "completed": True, "optional": False}],
        historial_estado=[{"fromStatus": "informe_revision", "toStatus": "pendiente_cierre"}],
        lecciones_aprendidas=[{"description": "Validar datos antes del cierre"}],
    )
    test_db.add(cert)
    test_db.commit()
    test_db.refresh(cert)

    png_data = base64.b64encode(b"\x89PNG\r\n\x1a\nimage-data").decode("ascii")
    case = GtiTestCase(
        certification_id=cert.id,
        identificador="CP-EXPORT-001",
        nombre="Consulta de saldos",
        estado="completo",
        request="<request />",
        response="<response />",
        evidencias=["captura-servidor.png"],
        evidencia_imagenes=[f"data:image/png;base64,{png_data}"],
    )
    test_db.add(case)
    test_db.commit()
    test_db.refresh(case)

    duplicated_case = GtiTestCase(
        certification_id=cert.id,
        identificador="CP-EXPORT-001",
        hoja="ATM RTC ADQ",
        nombre="Consulta de saldos duplicada",
        estado="completo",
        request="<request-duplicado />",
        response="<response-duplicado />",
        observaciones="Ejecucion duplicada valida",
    )
    case.hoja = "ATM RTC ADQ"
    test_db.add(duplicated_case)
    test_db.commit()
    test_db.refresh(duplicated_case)

    defect = GtiDefect(
        certification_id=cert.id,
        test_case_id=case.id,
        identificador="BUG-EXPORT-001",
        descripcion="Respuesta incorrecta",
        estado="cerrado",
        clasificacion="medio",
        detalle_solucion="Se corrigió la respuesta",
    )
    test_db.add(defect)
    test_db.commit()

    response = client.get(f"/api/gti/certifications/{cert.id}/export-package")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"
    assert "filename*=utf-8''EXPEDIENTE_Certificaci%C3%B3n%20completa.zip" in response.headers[
        "content-disposition"
    ]

    with ZipFile(BytesIO(response.content)) as package:
        names = set(package.namelist())
        root = "EXPEDIENTE_Certificación completa"
        assert f"{root}/MANIFIESTO.txt" in names
        assert f"{root}/00_Resumen/resumen_certificacion.json" in names
        assert f"{root}/01_Casos_prueba/casos_prueba.csv" in names
        assert f"{root}/01_Casos_prueba/casos_prueba.json" in names
        assert f"{root}/02_Defectos/matriz_defectos.csv" in names
        assert f"{root}/02_Defectos/matriz_defectos.json" in names
        assert f"{root}/03_Evidencias/CP-EXPORT-001/evidencia_001.png" in names
        assert f"{root}/03_Evidencias/CP-EXPORT-001/referencias.txt" in names
        assert f"{root}/03_Evidencias/INDICE.txt" in names
        case_documents = sorted(
            name
            for name in names
            if name.startswith(f"{root}/03_Evidencias/Documentos_Word/ATM RTC ADQ/")
            and name.endswith(".docx")
        )
        assert len(case_documents) == 2
        assert f"{root}/04_Trazabilidad/historial_estados.json" in names
        assert f"{root}/04_Trazabilidad/documentacion.json" in names
        assert f"{root}/04_Trazabilidad/lecciones_aprendidas.json" in names

        summary = json.loads(package.read(f"{root}/00_Resumen/resumen_certificacion.json"))
        cases = json.loads(package.read(f"{root}/01_Casos_prueba/casos_prueba.json"))
        defects = json.loads(package.read(f"{root}/02_Defectos/matriz_defectos.json"))
        manifest = package.read(f"{root}/MANIFIESTO.txt").decode("utf-8")
        generated_document = Document(BytesIO(package.read(case_documents[0])))
        generated_document_text = "\n".join(paragraph.text for paragraph in generated_document.paragraphs)

    assert summary["codigoRequerimiento"] == "REQ-EXPORT-001"
    assert summary["estado"] == "pendiente_cierre"
    assert len(cases) == 2
    assert cases[0]["identificador"] == "CP-EXPORT-001"
    assert defects[0]["identificador"] == "BUG-EXPORT-001"
    assert "Casos de prueba: 2" in manifest
    assert "Documentos Word por caso: 2" in manifest
    assert "Defectos: 1" in manifest
    assert "Caso CP-EXPORT-001" in generated_document_text
    assert "REQ <request" in generated_document_text

    test_db.expire_all()
    unchanged = test_db.query(GtiCertification).filter(GtiCertification.id == cert.id).one()
    assert unchanged.estado == "pendiente_cierre"
