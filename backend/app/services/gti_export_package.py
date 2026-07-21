import base64
import csv
import json
import shutil
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable
from uuid import uuid4

from app.config import settings
from app.models import GtiCertification, GtiDefect, GtiTestCase
from app.services.docx_generator import sanitize_filename
from app.services.gti_documentation import generate_case_document


IMAGE_MIME_EXTENSIONS = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/bmp": ".bmp",
}


def _date_value(value: Any) -> str:
    if value is None:
        return ""
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def _write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _write_csv(path: Path, rows: list[dict[str, Any]], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({
                key: json.dumps(value, ensure_ascii=False) if isinstance(value, (list, dict)) else value
                for key, value in row.items()
            })


def _certification_payload(cert: GtiCertification, case_count: int, defect_count: int) -> dict[str, Any]:
    return {
        "id": cert.id,
        "codigoRequerimiento": cert.codigo_requerimiento,
        "nombre": cert.nombre,
        "tipo": cert.tipo,
        "solicitante": cert.solicitante,
        "responsableFuncional": cert.responsable_funcional,
        "administradorQA": cert.administrador_qa,
        "testerQA": cert.tester_qa,
        "estado": cert.estado,
        "prioridad": cert.prioridad,
        "fechaSolicitud": cert.fecha_solicitud,
        "fechaPlanInicio": cert.fecha_plan_inicio,
        "fechaPlanFin": cert.fecha_plan_fin,
        "fechaRealInicio": cert.fecha_real_inicio,
        "fechaRealFin": cert.fecha_real_fin,
        "descripcion": cert.descripcion,
        "etiquetas": cert.etiquetas or [],
        "testerQaList": cert.tester_qa_list or [],
        "totalCasos": case_count,
        "totalDefectos": defect_count,
        "createdAt": _date_value(cert.created_at),
        "updatedAt": _date_value(cert.updated_at),
    }


def _case_payload(case: GtiTestCase) -> dict[str, Any]:
    return {
        "id": case.id,
        "certificationId": case.certification_id,
        "identificador": case.identificador,
        "hoja": case.hoja,
        "tipoPrueba": case.tipo_prueba,
        "origenTransaccion": case.origen_transaccion,
        "preRequisitos": case.pre_requisitos,
        "nombre": case.nombre,
        "descripcion": case.descripcion,
        "resultadoEsperado": case.resultado_esperado,
        "tipoLectura": case.tipo_lectura,
        "restriccionResultado": case.restriccion_resultado,
        "clasificacion": case.clasificacion,
        "ipOrigen": case.ip_origen,
        "ipDestino": case.ip_destino,
        "puerto": case.puerto,
        "estado": case.estado,
        "request": case.request,
        "response": case.response,
        "observaciones": case.observaciones,
        "evidencias": case.evidencias or [],
        "evidenciaImagenes": [f"evidencia_{index:03d}" for index, _ in enumerate(case.evidencia_imagenes or [], 1)],
        "etiquetas": case.etiquetas or [],
        "createdAt": _date_value(case.created_at),
        "updatedAt": _date_value(case.updated_at),
    }


def _defect_payload(defect: GtiDefect) -> dict[str, Any]:
    return {
        "id": defect.id,
        "certificationId": defect.certification_id,
        "testCaseId": defect.test_case_id,
        "identificador": defect.identificador,
        "descripcion": defect.descripcion,
        "pasosReproducir": defect.pasos_reproducir,
        "fechaIdentificacion": defect.fecha_identificacion,
        "estado": defect.estado,
        "clasificacion": defect.clasificacion,
        "evidencias": defect.evidencias or [],
        "versionProducto": defect.version_producto,
        "responsableSolucion": defect.responsable_solucion,
        "fechaSolucion": defect.fecha_solucion,
        "detalleSolucion": defect.detalle_solucion,
        "etiquetas": defect.etiquetas or [],
        "createdAt": _date_value(defect.created_at),
        "updatedAt": _date_value(defect.updated_at),
    }


def _decode_data_image(value: str) -> tuple[bytes, str] | None:
    if not value.startswith("data:") or ";base64," not in value:
        return None
    header, encoded = value.split(",", 1)
    mime_type = header[5:].split(";", 1)[0].lower()
    extension = IMAGE_MIME_EXTENSIONS.get(mime_type)
    if not extension:
        return None
    try:
        return base64.b64decode(encoded, validate=True), extension
    except (ValueError, base64.binascii.Error):
        return None


def _is_allowed_evidence_path(path: Path) -> bool:
    try:
        resolved = path.expanduser().resolve()
    except (OSError, ValueError):
        return False
    for root in (settings.UPLOADS_DIR, settings.OUTPUT_DIR):
        try:
            resolved.relative_to(root.resolve())
            return resolved.exists() and resolved.is_file()
        except (ValueError, OSError):
            continue
    return False


def _export_evidence_items(items: Iterable[Any], destination: Path, prefix: str) -> tuple[int, list[str]]:
    destination.mkdir(parents=True, exist_ok=True)
    exported = 0
    references: list[str] = []

    for index, item in enumerate(items, 1):
        if not isinstance(item, str) or not item.strip():
            references.append(json.dumps(item, ensure_ascii=False))
            continue
        value = item.strip()
        decoded = _decode_data_image(value)
        if decoded:
            content, extension = decoded
            (destination / f"{prefix}_{index:03d}{extension}").write_bytes(content)
            exported += 1
            continue

        candidate = Path(value)
        if _is_allowed_evidence_path(candidate):
            safe_name = sanitize_filename(candidate.name) or f"archivo_{index:03d}"
            shutil.copy2(candidate, destination / f"{index:03d}_{safe_name}")
            exported += 1
            continue

        references.append(value)

    return exported, references


def _write_references(path: Path, references: list[str]) -> None:
    if references:
        path.write_text("\n".join(references) + "\n", encoding="utf-8")


def generate_certification_export_package(
    cert: GtiCertification,
    test_cases: list[GtiTestCase],
    defects: list[GtiDefect],
) -> Path:
    export_run = settings.OUTPUT_DIR / "exports" / f"gti_cert_{cert.id}" / uuid4().hex[:10]
    certification_name = (cert.nombre or "").strip() or cert.codigo_requerimiento or str(cert.id)
    root_name = sanitize_filename(f"EXPEDIENTE_{certification_name}")
    root = export_run / root_name
    root.mkdir(parents=True, exist_ok=True)

    summary = _certification_payload(cert, len(test_cases), len(defects))
    case_rows = [_case_payload(case) for case in test_cases]
    defect_rows = [_defect_payload(defect) for defect in defects]

    _write_json(root / "00_Resumen" / "resumen_certificacion.json", summary)
    _write_json(root / "01_Casos_prueba" / "casos_prueba.json", case_rows)
    _write_csv(
        root / "01_Casos_prueba" / "casos_prueba.csv",
        case_rows,
        list(case_rows[0].keys()) if case_rows else list(_case_payload(GtiTestCase()).keys()),
    )
    _write_json(root / "02_Defectos" / "matriz_defectos.json", defect_rows)
    _write_csv(
        root / "02_Defectos" / "matriz_defectos.csv",
        defect_rows,
        list(defect_rows[0].keys()) if defect_rows else list(_defect_payload(GtiDefect()).keys()),
    )

    exported_evidence = 0
    reference_count = 0
    word_document_count = 0
    used_case_directories: set[str] = set()
    used_word_paths: set[Path] = set()
    for case_index, case in enumerate(test_cases, 1):
        case_name = sanitize_filename(case.identificador or f"caso_{case.id or case_index}")
        case_directory_name = case_name
        if case_directory_name.lower() in used_case_directories:
            case_directory_name = sanitize_filename(f"{case_name}_caso_{case.id or case_index}")
        used_case_directories.add(case_directory_name.lower())

        case_dir = root / "03_Evidencias" / case_directory_name
        image_count, image_refs = _export_evidence_items(case.evidencia_imagenes or [], case_dir, "evidencia")
        file_count, file_refs = _export_evidence_items(case.evidencias or [], case_dir, "archivo")
        references = image_refs + file_refs
        _write_references(case_dir / "referencias.txt", references)
        exported_evidence += image_count + file_count
        reference_count += len(references)

        evidence_files = sorted(
            path
            for path in case_dir.iterdir()
            if path.is_file() and path.name != "referencias.txt"
        )
        sheet_name = sanitize_filename((case.hoja or "").strip() or "Sin_hoja")
        word_dir = root / "03_Evidencias" / "Documentos_Word" / sheet_name
        word_stem = case_name
        word_path_key = word_dir / f"{word_stem}.docx"
        if word_path_key in used_word_paths:
            word_stem = sanitize_filename(f"{case_name}_caso_{case.id or case_index}")
            word_path_key = word_dir / f"{word_stem}.docx"
        used_word_paths.add(word_path_key)
        generate_case_document(
            cert=cert,
            case=case,
            output_dir=word_dir,
            evidence_files=evidence_files,
            registered_evidence=references,
            filename_stem=word_stem,
        )
        word_document_count += 1

    for defect in defects:
        defect_dir = root / "03_Evidencias" / "Defectos" / sanitize_filename(defect.identificador or f"defecto_{defect.id}")
        file_count, references = _export_evidence_items(defect.evidencias or [], defect_dir, "evidencia")
        _write_references(defect_dir / "referencias.txt", references)
        exported_evidence += file_count
        reference_count += len(references)

    evidence_index = root / "03_Evidencias" / "INDICE.txt"
    evidence_index.parent.mkdir(parents=True, exist_ok=True)
    evidence_index.write_text(
        "\n".join([
            "ÍNDICE DE EVIDENCIAS",
            f"Documentos Word por caso: {word_document_count}",
            f"Archivos incluidos: {exported_evidence}",
            f"Referencias registradas: {reference_count}",
            "",
            "Las referencias que no correspondían a archivos seguros del proyecto se conservan como texto.",
        ]) + "\n",
        encoding="utf-8",
    )

    traceability = root / "04_Trazabilidad"
    _write_json(traceability / "documentacion.json", cert.documentacion or [])
    _write_json(traceability / "historial_estados.json", cert.historial_estado or [])
    _write_json(traceability / "suspensiones.json", cert.suspensiones or [])
    _write_json(traceability / "lecciones_aprendidas.json", cert.lecciones_aprendidas or [])

    generated_at = datetime.now(timezone.utc).isoformat()
    manifest = "\n".join([
        "EXPEDIENTE DE CERTIFICACIÓN QA",
        f"Código: {cert.codigo_requerimiento}",
        f"Nombre: {cert.nombre}",
        f"Estado de la copia: {cert.estado}",
        f"Generado: {generated_at}",
        "",
        f"Casos de prueba: {len(test_cases)}",
        f"Documentos Word por caso: {word_document_count}",
        f"Defectos: {len(defects)}",
        f"Archivos de evidencia incluidos: {exported_evidence}",
        f"Referencias de evidencia registradas: {reference_count}",
        "",
        "Este expediente es una copia de solo lectura. Su generación no modifica la certificación.",
    ])
    (root / "MANIFIESTO.txt").write_text(manifest + "\n", encoding="utf-8")

    zip_path = export_run / f"{root_name}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as package:
        for file_path in sorted(root.rglob("*")):
            if file_path.is_file():
                package.write(file_path, arcname=file_path.relative_to(export_run))
    return zip_path
