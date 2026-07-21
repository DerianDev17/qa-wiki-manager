import logging
import zipfile
from pathlib import Path
from typing import Any, Iterable
from uuid import uuid4

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt

from app.config import settings
from app.models import GtiCertification, GtiTestCase
from app.services.docx_generator import sanitize_filename
from app.services.template_engine import build_replacement_data, replace_tokens_with_runs

logger = logging.getLogger(__name__)

FINAL_CERTIFICATION_STATUSES = {"certificada", "no_certificada", "cerrada"}
SUPPORTED_IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".bmp", ".gif"}
SUPPORTED_EVIDENCE_SUFFIXES = SUPPORTED_IMAGE_SUFFIXES | {".docx", ".doc", ".pdf", ".xlsx", ".xls", ".txt"}
PROJECT_TEMPLATE_PATH = Path(__file__).resolve().parents[2] / "assets" / "plantilla.docx"


def normalize_match_key(value: str) -> str:
    return "".join(ch.lower() for ch in value if ch.isalnum())


def is_completed_certification(cert: GtiCertification) -> bool:
    return cert.estado in FINAL_CERTIFICATION_STATUSES


def certification_to_documentation_response(cert: GtiCertification) -> dict[str, Any]:
    return {
        "id": cert.id,
        "codigoRequerimiento": cert.codigo_requerimiento,
        "nombre": cert.nombre,
        "estado": cert.estado,
        "testerQA": cert.tester_qa,
        "responsable": cert.tester_qa or cert.administrador_qa or cert.responsable_funcional,
        "fechaInicio": cert.fecha_real_inicio or cert.fecha_solicitud or "",
        "fechaFin": cert.fecha_real_fin or "",
        "totalCases": len(getattr(cert, "test_cases", []) or []),
    }


def _iter_evidence_files(evidence_root: str | Path | None) -> list[Path]:
    if not evidence_root:
        return []
    root = Path(evidence_root).expanduser()
    if not root.exists() or not root.is_dir():
        return []
    files: list[Path] = []
    for path in root.rglob("*"):
        if path.is_file() and path.suffix.lower() in SUPPORTED_EVIDENCE_SUFFIXES:
            files.append(path)
    return files


def _match_case_files(case: GtiTestCase, evidence_files: Iterable[Path]) -> list[Path]:
    case_key = normalize_match_key(case.identificador or "")
    if not case_key:
        return []
    matches = [
        path for path in evidence_files
        if case_key in normalize_match_key(path.stem)
    ]
    return sorted(matches, key=lambda path: path.name.lower())


def _case_registered_evidence(case: GtiTestCase) -> list[str]:
    values: list[str] = []
    for item in (case.evidencias or []):
        if isinstance(item, str) and item.strip():
            values.append(item.strip())
    for item in (case.evidencia_imagenes or []):
        if isinstance(item, str) and item.strip():
            values.append(item.strip())
    return values


def _evidence_file_payload(path: Path) -> dict[str, Any]:
    return {
        "name": path.name,
        "path": str(path),
        "suffix": path.suffix.lower(),
        "is_image": path.suffix.lower() in SUPPORTED_IMAGE_SUFFIXES,
        "size": path.stat().st_size if path.exists() else 0,
    }


def build_documentation_preview(
    cert: GtiCertification,
    test_cases: list[GtiTestCase],
    evidence_root: str | Path | None,
) -> dict[str, Any]:
    evidence_files = _iter_evidence_files(evidence_root)
    case_rows = []

    for case in test_cases:
        matched_files = _match_case_files(case, evidence_files)
        registered = _case_registered_evidence(case)
        has_evidence = bool(matched_files or registered)
        case_rows.append({
            "test_case_id": case.id,
            "identificador": case.identificador,
            "nombre": case.nombre,
            "estado": case.estado,
            "has_request": bool((case.request or "").strip()),
            "has_response": bool((case.response or "").strip()),
            "has_observations": bool((case.observaciones or "").strip()),
            "has_evidence": has_evidence,
            "registered_evidence": registered,
            "evidence_files": [_evidence_file_payload(path) for path in matched_files],
        })

    cases_with_evidence = len([row for row in case_rows if row["has_evidence"]])
    cases_with_request = len([row for row in case_rows if row["has_request"]])
    cases_with_response = len([row for row in case_rows if row["has_response"]])

    return {
        "certification": certification_to_documentation_response(cert),
        "evidence_root": str(evidence_root or ""),
        "summary": {
            "total_cases": len(case_rows),
            "cases_with_request": cases_with_request,
            "cases_with_response": cases_with_response,
            "cases_with_evidence": cases_with_evidence,
            "cases_missing_evidence": len(case_rows) - cases_with_evidence,
        },
        "cases": case_rows,
    }


def _get_template_path(template_path: str | Path | None) -> Path | None:
    if template_path:
        path = Path(template_path).expanduser()
        if path.exists() and path.is_file() and path.suffix.lower() == ".docx":
            return path
    default_path = settings.ASSETS_DIR / "plantilla.docx"
    if default_path.exists():
        return default_path
    if PROJECT_TEMPLATE_PATH.exists():
        return PROJECT_TEMPLATE_PATH
    return None


def _apply_replacements(doc: Document, replacements: dict[str, str]) -> None:
    for paragraph in doc.paragraphs:
        replace_tokens_with_runs(paragraph, replacements)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for paragraph in cell.paragraphs:
                    replace_tokens_with_runs(paragraph, replacements)


def _find_labeled_cell(doc: Document, label: str):
    normalized_label = normalize_match_key(label)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                first_text = cell.paragraphs[0].text if cell.paragraphs else ""
                if normalize_match_key(first_text).startswith(normalized_label):
                    return cell
    return None


def _available_cell_paragraph(cell):
    for paragraph in cell.paragraphs[1:]:
        has_drawing = bool(paragraph._p.xpath(".//w:drawing | .//w:pict | .//w:object"))
        if not paragraph.text.strip() and not has_drawing:
            return paragraph
    return cell.add_paragraph()


def _append_cell_text(cell, value: str, *, font_name: str = "Arial", font_size: int = 9) -> None:
    if not value or value in cell.text:
        return
    paragraph = _available_cell_paragraph(cell)
    run = paragraph.add_run(value)
    run.font.name = font_name
    run.font.size = Pt(font_size)


def _populate_template_case_slots(
    doc: Document,
    case: GtiTestCase,
    evidence_files: list[Path],
) -> bool:
    description_cell = _find_labeled_cell(doc, "Descripción de Casos de Prueba")
    request_cell = _find_labeled_cell(doc, "REQ XML")
    response_cell = _find_labeled_cell(doc, "RESP XML")
    observations_cell = _find_labeled_cell(doc, "Observaciones")
    image_cell = _find_labeled_cell(doc, "imagen de Prueba")

    if description_cell:
        _append_cell_text(description_cell, case.nombre or "", font_size=10)
    if request_cell:
        _append_cell_text(request_cell, case.request or "", font_name="Consolas", font_size=8)
    if response_cell:
        _append_cell_text(response_cell, case.response or "", font_name="Consolas", font_size=8)
    if observations_cell:
        _append_cell_text(observations_cell, case.observaciones or "", font_size=9)

    if not image_cell:
        return False

    image_files = [path for path in evidence_files if path.suffix.lower() in SUPPORTED_IMAGE_SUFFIXES]
    for image_path in image_files:
        try:
            paragraph = _available_cell_paragraph(image_cell)
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            paragraph.add_run().add_picture(str(image_path), width=Inches(4.8))
        except Exception as exc:
            logger.warning("Could not add evidence image %s to template slot: %s", image_path, exc)
    return True


def _append_image_evidence(doc: Document, evidence_files: list[Path]) -> None:
    image_files = [path for path in evidence_files if path.suffix.lower() in SUPPORTED_IMAGE_SUFFIXES]
    if not image_files:
        return

    doc.add_paragraph("Evidencia grafica")
    for image_path in image_files:
        try:
            doc.add_paragraph(image_path.name)
            doc.add_picture(str(image_path), width=Inches(5.8))
        except Exception as exc:
            logger.warning("Could not add evidence image %s: %s", image_path, exc)


def _append_evidence_references(doc: Document, evidence_files: list[Path], registered: list[str]) -> None:
    references = [path.name for path in evidence_files if path.suffix.lower() not in SUPPORTED_IMAGE_SUFFIXES]
    references.extend(registered)
    if not references:
        return

    doc.add_paragraph("Archivos de evidencia")
    for ref in references:
        doc.add_paragraph(ref, style="List Bullet")


def generate_case_document(
    cert: GtiCertification,
    case: GtiTestCase,
    output_dir: str | Path,
    template_path: str | Path | None = None,
    evidence_files: list[Path] | None = None,
    registered_evidence: list[str] | None = None,
    filename_stem: str | None = None,
) -> Path:
    output = Path(output_dir)
    output.mkdir(parents=True, exist_ok=True)

    template = _get_template_path(template_path)
    doc = Document(str(template)) if template else Document()
    if not template:
        doc.add_heading(f"Caso {case.identificador}", level=1)

    cert_data = {
        "name": cert.nombre,
        "environment": "QA",
        "version": cert.codigo_requerimiento,
        "terminal_type": cert.tipo,
        "responsible": cert.tester_qa or cert.administrador_qa or cert.responsable_funcional,
        "fecha": cert.fecha_real_inicio or cert.fecha_solicitud or "",
    }
    replacements = build_replacement_data(
        cert_data,
        case.identificador,
        {
            "{{TITULO}}": case.nombre or "",
            "{{REQ_XML}}": case.request or "",
            "{{RESP_XML}}": case.response or "",
            "{{OBSERVACIONES}}": case.observaciones or "",
            "{{IMAGEN}}": "",
        },
    )
    _apply_replacements(doc, replacements)

    files = evidence_files or []
    images_handled_by_template = _populate_template_case_slots(doc, case, files)
    if not images_handled_by_template:
        _append_image_evidence(doc, files)
    references = _case_registered_evidence(case) if registered_evidence is None else registered_evidence
    _append_evidence_references(doc, files, references)

    filename = sanitize_filename(filename_stem or case.identificador or f"caso-{case.id}") + ".docx"
    path = output / filename
    doc.save(path)
    return path


def generate_documentation_package(
    cert: GtiCertification,
    test_cases: list[GtiTestCase],
    evidence_root: str | Path | None,
    output_dir: str | Path | None = None,
    template_path: str | Path | None = None,
    include_cases_without_evidence: bool = True,
) -> dict[str, Any]:
    evidence_files = _iter_evidence_files(evidence_root)
    if output_dir:
        base_dir = Path(output_dir).expanduser() / sanitize_filename(cert.nombre)
    else:
        base_dir = settings.OUTPUT_DIR / "docx" / f"gti_cert_{cert.id}" / uuid4().hex[:10]
    base_dir.mkdir(parents=True, exist_ok=True)

    sheets = set(case.hoja.strip() for case in test_cases if case.hoja and case.hoja.strip())

    generated_files = []
    errors = []
    for case in test_cases:
        matches = _match_case_files(case, evidence_files)
        if not include_cases_without_evidence and not matches and not _case_registered_evidence(case):
            continue
        hoja = (case.hoja or "").strip()
        if hoja and sheets:
            case_dir = base_dir / sanitize_filename(hoja)
        else:
            case_dir = base_dir
        try:
            path = generate_case_document(cert, case, case_dir, template_path, matches)
            generated_files.append({
                "test_case_id": case.id,
                "identificador": case.identificador,
                "filename": path.name,
                "path": str(path),
                "hoja": hoja or None,
                "download_url": str(path),
            })
        except Exception as exc:
            logger.exception("Could not generate documentation for case %s", case.identificador)
            errors.append({
                "test_case_id": case.id,
                "identificador": case.identificador,
                "message": str(exc),
            })

    zip_path = None
    if generated_files:
        certification_name = (cert.nombre or "").strip() or cert.codigo_requerimiento or str(cert.id)
        zip_name = sanitize_filename(f"{certification_name}_evidencias.zip")
        zip_path = base_dir / zip_name
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as package:
            for item in generated_files:
                arcname = item["filename"]
                if item.get("hoja"):
                    arcname = f"{sanitize_filename(item['hoja'])}/{arcname}"
                package.write(item["path"], arcname=arcname)

    preview = build_documentation_preview(cert, test_cases, evidence_root)
    return {
        "certification": certification_to_documentation_response(cert),
        "summary": {
            **preview["summary"],
            "generated": len(generated_files),
            "errors": len(errors),
        },
        "files": generated_files,
        "zip_file": {
            "filename": zip_path.name,
            "path": str(zip_path),
            "download_url": str(zip_path),
        } if zip_path else None,
        "errors": errors,
    }


def is_download_path_allowed(path: Path) -> bool:
    try:
        resolved = path.resolve()
        output_root = settings.OUTPUT_DIR.resolve()
        resolved.relative_to(output_root)
        return resolved.exists() and resolved.is_file()
    except ValueError:
        return False
    except OSError:
        return False
