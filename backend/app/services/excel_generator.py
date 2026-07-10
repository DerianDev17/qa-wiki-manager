import logging
import os
import json
from pathlib import Path
from copy import copy
from typing import Dict, Any, List, Optional
from datetime import datetime

import openpyxl
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from openpyxl.utils import get_column_letter

logger = logging.getLogger(__name__)


TOKEN_PATTERN = "{{}}"

DEFAULT_FOR2_TOKENS = {
    "{{PROYECTO}}": "name",
    "{{AMBIENTE}}": "environment",
    "{{VERSION}}": "version",
    "{{TIPO_TERMINAL}}": "terminal_type",
    "{{RESPONSABLE}}": "responsible",
    "{{FECHA_INICIO}}": "fecha",
}


def generate_for2_excel(
    template_path: str | Path,
    output_path: str | Path,
    cert_data: Dict[str, Any],
    test_cases: List[Dict[str, Any]],
    token_mapping: Optional[Dict[str, str]] = None,
) -> str:
    template_path = Path(template_path)
    output_path = Path(output_path)

    if not template_path.exists():
        raise FileNotFoundError(f"Template not found: {template_path}")

    wb = openpyxl.load_workbook(template_path)
    ws = wb.active

    base_tokens = {**DEFAULT_FOR2_TOKENS}
    if token_mapping:
        base_tokens.update(token_mapping)

    _fill_header_tokens(ws, cert_data, base_tokens)

    fecha = cert_data.get("fecha") or (
        str(cert_data.get("created_at", ""))[:10] if cert_data.get("created_at") else ""
    )
    extra_replacements = {
        "{{FECHA_INICIO}}": fecha,
        "{{PROYECTO}}": cert_data.get("name", ""),
        "{{AMBIENTE}}": cert_data.get("environment", ""),
        "{{VERSION}}": cert_data.get("version", ""),
        "{{TIPO_TERMINAL}}": cert_data.get("terminal_type", ""),
        "{{RESPONSABLE}}": cert_data.get("responsible", ""),
    }

    template_rows = _find_case_template_row(ws, test_cases)

    if template_rows is not None:
        _fill_case_rows(ws, template_rows, test_cases, extra_replacements)
    else:
        _append_case_rows(ws, test_cases, extra_replacements)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(output_path))
    logger.info(f"Generated FOR-2 Excel: {output_path}")
    return str(output_path)


def _fill_header_tokens(ws, cert_data: Dict[str, Any], tokens: Dict[str, str]):
    for row in ws.iter_rows(min_row=1, max_row=20):
        for cell in row:
            if cell.value and isinstance(cell.value, str):
                val = cell.value
                for token, field in tokens.items():
                    if token in val:
                        replacement = cert_data.get(field, "")
                        if replacement is not None:
                            cell.value = val.replace(token, str(replacement))
                            val = cell.value


def _find_case_template_row(ws, test_cases: List[Dict[str, Any]]) -> Optional[int]:
    for row_idx in range(1, ws.max_row + 1):
        row_values = []
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            val = cell.value
            if val and isinstance(val, str):
                row_values.append(val)

        combined = " ".join(str(v) for v in row_values if v)
        if "{{CASE_ID}}" in combined or "{{case_id}}" in combined.lower():
            start_row = row_idx
            end_row = row_idx
            blank_rows = 0
            for r in range(row_idx + 1, min(row_idx + 50, ws.max_row + 1)):
                row_has_data = any(
                    ws.cell(row=r, column=c).value is not None
                    for c in range(1, ws.max_column + 1)
                )
                if not row_has_data:
                    blank_rows += 1
                    if blank_rows >= 2:
                        break
                else:
                    end_row = r
                    blank_rows = 0

            return (start_row, end_row)
    return None


def _fill_case_rows(ws, template_rows: tuple, test_cases: List[Dict[str, Any]], extra: Dict[str, str]):
    start_row, end_row = template_rows
    template_row_count = end_row - start_row + 1
    case_count = len(test_cases)

    if case_count <= 1:
        _fill_single_case_row(ws, start_row, end_row, test_cases[0] if test_cases else None, extra)
        return

    ws.insert_rows(start_row, (case_count - 1) * template_row_count)

    for i, case in enumerate(test_cases):
        row_offset = start_row + i * template_row_count
        _copy_row_style(ws, start_row + template_row_count - 1, row_offset, template_row_count)

        for offset in range(template_row_count):
            current_row = row_offset + offset
            src_row = start_row + template_row_count + offset
            for col_idx in range(1, ws.max_column + 1):
                src_cell = ws.cell(row=src_row, column=col_idx)
                dst_cell = ws.cell(row=current_row, column=col_idx)
                dst_cell.value = src_cell.value
                if dst_cell.value and isinstance(dst_cell.value, str):
                    dst_cell.value = _replace_case_tokens(dst_cell.value, case, extra)


def _fill_single_case_row(ws, start_row: int, end_row: int, case: Optional[Dict[str, Any]], extra: Dict[str, str]):
    for row_idx in range(start_row, end_row + 1):
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            if cell.value and isinstance(cell.value, str):
                cell.value = _replace_case_tokens(cell.value, case, extra)


def _append_case_rows(ws, test_cases: List[Dict[str, Any]], extra: Dict[str, str]):
    row = ws.max_row + 2
    for case in test_cases:
        col = 1
        case_id = f"{case.get('prefix', '')}{case.get('case_number', '')}"
        ws.cell(row=row, column=col, value=case_id)
        ws.cell(row=row, column=col + 1, value=case.get("case_name", ""))
        ws.cell(row=row, column=col + 2, value=case.get("req_xml", ""))
        ws.cell(row=row, column=col + 3, value=case.get("resp_xml", ""))
        ws.cell(row=row, column=col + 4, value=case.get("observations", ""))
        ws.cell(row=row, column=col + 5, value=case.get("status", ""))
        row += 1


def _replace_case_tokens(text: str, case: Optional[Dict[str, Any]], extra: Dict[str, str]) -> str:
    if not case:
        case = {}
    replacements = {
        "{{CASE_ID}}": f"{case.get('prefix', '')}{case.get('case_number', '')}",
        "{{case_id}}": f"{case.get('prefix', '')}{case.get('case_number', '')}",
        "{{REQ_XML}}": case.get("req_xml") or "",
        "{{req_xml}}": case.get("req_xml") or "",
        "{{RESP_XML}}": case.get("resp_xml") or "",
        "{{resp_xml}}": case.get("resp_xml") or "",
        "{{OBSERVACIONES}}": case.get("observations") or "",
        "{{observaciones}}": case.get("observations") or "",
        "{{ESTADO}}": case.get("status") or "",
        "{{estado}}": case.get("status") or "",
        "{{CASE_NAME}}": case.get("case_name") or "",
        "{{case_name}}": case.get("case_name") or "",
    }
    replacements.update(extra)
    result = text
    for token, value in replacements.items():
        if token in result:
            result = result.replace(token, str(value) if value else "")
    return result


def _copy_row_style(ws, src_row: int, dst_row: int, row_count: int):
    for offset in range(row_count):
        s_row = src_row + offset
        d_row = dst_row + offset
        for col_idx in range(1, ws.max_column + 1):
            src = ws.cell(row=s_row, column=col_idx)
            dst = ws.cell(row=d_row, column=col_idx)
            if src.has_style:
                dst.font = copy(src.font)
                dst.border = copy(src.border)
                dst.fill = copy(src.fill)
                dst.number_format = copy(src.number_format)
                dst.protection = copy(src.protection)
                dst.alignment = copy(src.alignment)
