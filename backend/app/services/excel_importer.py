import logging
import openpyxl
from io import BytesIO
from typing import List, Dict, Any, Tuple, Optional

from app.models import TestCase, CaseStatus

logger = logging.getLogger(__name__)

COLUMN_KEYWORDS = {
    "case_number": ["identificador", "id", "caso", "code", "número", "numero"],
    "case_name": ["nombre", "name", "descripción", "descripcion", "titulo", "título"],
    "req_xml": ["request", "solicitud", "req", "entrada", "xml req", "petición"],
    "resp_xml": ["response", "respuesta", "resp", "salida", "xml res", "resultado esperado"],
    "observations": ["observacion", "observación", "observaciones", "notas", "comentario", "comentarios", "nota"],
    "status": ["estado", "status", "situacion", "situación"],
    "description": ["descripción", "descripcion", "detalle", "description", "pre-requisitos"],
}

def analyze_columns(file_content: bytes) -> List[Dict[str, Any]]:
    workbook = openpyxl.load_workbook(BytesIO(file_content), data_only=True)
    result = []

    for sheet_name in workbook.sheetnames:
        if sheet_name.strip().lower() in {"estatus", "status"}:
            continue

        ws = workbook[sheet_name]
        header_row = _find_header_row(ws)

        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=header_row, column=col_idx)
            if cell.value:
                header_text = str(cell.value).strip()
                matched_field = _match_column(header_text)
                sample_values = []
                for row_idx in range(header_row + 1, min(header_row + 4, ws.max_row + 1)):
                    val = ws.cell(row=row_idx, column=col_idx).value
                    if val is not None:
                        sample_values.append(str(val).strip()[:80])

                result.append({
                    "sheet": sheet_name,
                    "column_index": col_idx,
                    "header": header_text,
                    "matched_field": matched_field,
                    "sample_values": sample_values,
                })

    return result


def _find_header_row(ws) -> int:
    for row_idx, row in enumerate(ws.iter_rows(min_row=1, max_row=20, values_only=True), start=1):
        if row and any(
            cell and any(kw in str(cell).strip().lower() for kw in COLUMN_KEYWORDS["case_number"])
            for cell in row if cell
        ):
            return row_idx
    return 1


def _find_header_row_for_sheet(ws) -> int:
    return _find_header_row(ws)


def _match_column(header: str) -> Optional[str]:
    header_lower = header.lower().strip()
    for field, keywords in COLUMN_KEYWORDS.items():
        for kw in keywords:
            if kw in header_lower:
                return field
    return None


SKIP_SHEET_NAMES = {"estatus", "status"}
SKIP_ID_PATTERNS = ["casos de prueba", "re-testing", "resumen"]


def parse_excel_file(file_content: bytes, column_mapping: Optional[Dict[int, str]] = None) -> Tuple[List[Dict[str, Any]], List[str]]:
    workbook = openpyxl.load_workbook(BytesIO(file_content), data_only=True)
    all_cases = []
    sheet_names = []

    for sheet_name in workbook.sheetnames:
        if sheet_name.strip().lower() in SKIP_SHEET_NAMES:
            continue

        ws = workbook[sheet_name]
        sheet_names.append(sheet_name)

        header_row = _find_header_row_for_sheet(ws)

        if column_mapping:
            mapping = column_mapping
        else:
            mapping = {}
            for col_idx in range(1, ws.max_column + 1):
                cell = ws.cell(row=header_row, column=col_idx)
                if cell.value:
                    matched = _match_column(str(cell.value))
                    if matched:
                        mapping[col_idx] = matched

        id_col_idx = None
        name_col_idx = None
        for col_idx, field in mapping.items():
            if field == "case_number":
                id_col_idx = col_idx
            elif field == "case_name":
                name_col_idx = col_idx

        if not id_col_idx:
            for col_idx in range(1, ws.max_column + 1):
                val = ws.cell(row=header_row, column=col_idx).value
                if val and "identificador" in str(val).lower():
                    id_col_idx = col_idx
                    break
        if not id_col_idx:
            id_col_idx = 1

        data_start = header_row + 1

        for row_idx in range(data_start, ws.max_row + 1):
            case_id = ws.cell(row=row_idx, column=id_col_idx).value

            if case_id is None:
                continue
            case_id_str = str(case_id).strip()
            if not case_id_str:
                continue
            if any(pattern in case_id_str.lower() for pattern in SKIP_ID_PATTERNS):
                continue

            case_name = None
            if name_col_idx:
                name_val = ws.cell(row=row_idx, column=name_col_idx).value
                if name_val:
                    case_name = str(name_val).strip()

            req_xml = None
            resp_xml = None
            observations = None
            case_status = CaseStatus.PENDING.value

            for col_idx, field in mapping.items():
                val = ws.cell(row=row_idx, column=col_idx).value
                if val is None:
                    continue
                val_str = str(val).strip()
                if field == "req_xml":
                    req_xml = val_str
                elif field == "resp_xml":
                    resp_xml = val_str
                elif field == "observations":
                    observations = val_str
                elif field == "status":
                    mapped = _map_status(val_str)
                    if mapped:
                        case_status = mapped

            all_cases.append({
                "case_number": case_id_str,
                "prefix": "",
                "case_name": case_name,
                "sheet_name": sheet_name,
                "status": case_status,
                "req_xml": req_xml,
                "resp_xml": resp_xml,
                "observations": observations,
            })

    return all_cases, sheet_names


def _map_status(value: str) -> Optional[str]:
    v = value.lower().strip()
    mapping = {
        "pending": CaseStatus.PENDING.value,
        "pendiente": CaseStatus.PENDING.value,
        "in_progress": CaseStatus.IN_PROGRESS.value,
        "in progress": CaseStatus.IN_PROGRESS.value,
        "en progreso": CaseStatus.IN_PROGRESS.value,
        "progreso": CaseStatus.IN_PROGRESS.value,
        "approved": CaseStatus.APPROVED.value,
        "aprobado": CaseStatus.APPROVED.value,
        "rejected": CaseStatus.REJECTED.value,
        "rechazado": CaseStatus.REJECTED.value,
        "blocked": CaseStatus.BLOCKED.value,
        "bloqueado": CaseStatus.BLOCKED.value,
    }
    return mapping.get(v)


def import_test_cases_from_excel(
    db,
    certification_id: int,
    file_content: bytes,
    column_mapping: Optional[Dict[int, str]] = None,
    default_prefix: str = "",
) -> Tuple[int, List[str]]:
    cases_data, sheet_names = parse_excel_file(file_content, column_mapping)

    if not cases_data:
        return 0, sheet_names

    existing = set()
    existing_cases = db.query(TestCase.case_number, TestCase.prefix).filter(
        TestCase.certification_id == certification_id
    ).all()
    for cn, pref in existing_cases:
        existing.add((cn, pref or ""))

    from datetime import datetime
    now = datetime.utcnow()
    test_cases = []
    seen_in_batch = set()
    skipped = 0
    duplicates_in_file = 0

    for case_data in cases_data:
        cn = case_data["case_number"]
        pref = case_data["prefix"] or default_prefix
        key = (cn, pref)

        if key in existing:
            skipped += 1
            continue
        if key in seen_in_batch:
            duplicates_in_file += 1
            continue
        seen_in_batch.add(key)

        test_case = TestCase(
            certification_id=certification_id,
            case_number=cn,
            prefix=pref,
            case_name=case_data.get("case_name"),
            sheet_name=case_data.get("sheet_name"),
            status=case_data["status"],
            req_xml=case_data.get("req_xml"),
            resp_xml=case_data.get("resp_xml"),
            observations=case_data.get("observations"),
            created_at=now,
            updated_at=now,
        )
        test_cases.append(test_case)

    if not test_cases:
        return 0, sheet_names

    db.add_all(test_cases)
    db.commit()

    logger.info(
        f"Imported {len(test_cases)} test cases for certification {certification_id} "
        f"(skipped {skipped} existing, {duplicates_in_file} duplicates within file)"
    )
    return len(test_cases), sheet_names
