import logging
import os
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple
from docx import Document
from docx.shared import Inches

from app.services.template_engine import replace_tokens_with_runs, build_replacement_data

logger = logging.getLogger(__name__)


def sanitize_filename(name: str) -> str:
    invalid = '<>:"/\\|?*'
    for char in invalid:
        name = name.replace(char, "_")
    name = name.strip()
    if ".." in name:
        name = name.replace("..", "__")
    return name


def validate_image_path(img_path: str) -> bool:
    try:
        path = Path(img_path).resolve()
        from app.config import settings
        allowed_dirs = [settings.UPLOADS_DIR.resolve(), settings.OUTPUT_DIR.resolve()]
        for allowed_dir in allowed_dirs:
            try:
                path.relative_to(allowed_dir)
                return True
            except ValueError:
                continue
        return False
    except Exception:
        return False


def generate_single_docx(
    case_id: str,
    prefix: str,
    output_dir: str | Path,
    template_path: str | Path | None = None,
    cert_data: Dict[str, Any] | None = None,
    req_xml: str = "",
    resp_xml: str = "",
    observations: str = "",
    evidence_images: List[str | Path] | None = None,
) -> str:
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    full_case_id = f"{prefix.rstrip('-')}-{case_id}" if prefix else case_id
    filename = sanitize_filename(full_case_id) + ".docx"
    filepath = output_dir / filename

    if template_path and os.path.isfile(template_path):
        logger.debug(f"Using template: {template_path}")
        doc = Document(str(template_path))
    else:
        logger.debug("Creating basic document without template")
        doc = Document()
        doc.add_heading(f"Caso {full_case_id}", level=1)

    extra = {}
    if req_xml:
        extra["{{REQ_XML}}"] = req_xml
    if resp_xml:
        extra["{{RESP_XML}}"] = resp_xml
    if observations:
        extra["{{OBSERVACIONES}}"] = observations

    cert = cert_data or {}
    replacement = build_replacement_data(cert, full_case_id, extra)

    for p in doc.paragraphs:
        replace_tokens_with_runs(p, replacement)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    replace_tokens_with_runs(p, replacement)

    if evidence_images:
        added_count, skipped_count = _add_evidence_images(doc, evidence_images)
        if added_count > 0 or skipped_count > 0:
            logger.debug(f"Added {added_count} evidence images, skipped {skipped_count}")

    doc.save(str(filepath))
    logger.info(f"Generated DOCX: {filepath}")
    return str(filepath)


def generate_batch(
    prefix: str,
    count: int,
    digits: int,
    output_dir: str | Path,
    folder_name: str = "",
    template_path: str | Path | None = None,
    cert_data: Dict[str, Any] | None = None,
) -> Tuple[int, int, List[str]]:
    final_dir = Path(output_dir) / folder_name if folder_name else Path(output_dir)
    final_dir.mkdir(parents=True, exist_ok=True)

    created = 0
    errors = 0
    files = []
    error_details: List[Tuple[int, str]] = []

    if count <= 0:
        logger.warning(f"Invalid count ({count}), returning empty")
        return 0, 0, []

    logger.info(f"Starting batch generation: {count} documents to {final_dir}")

    for i in range(1, count + 1):
        number = str(i).zfill(digits)
        try:
            filepath = generate_single_docx(
                case_id=number,
                prefix=prefix,
                output_dir=final_dir,
                template_path=template_path,
                cert_data=cert_data,
            )
            files.append(filepath)
            created += 1
        except Exception as e:
            errors += 1
            error_details.append((i, str(e)))
            logger.error(f"Error generating document #{i}: {e}", exc_info=True)

    logger.info(f"Batch complete: {created} created, {errors} errors")
    if error_details:
        logger.warning(f"Error details: {error_details}")

    return created, errors, files


def _add_evidence_images(
    doc: Document, 
    image_paths: List[str | Path]
) -> Tuple[int, int]:
    added_count = 0
    skipped_count = 0
    
    for img_path in image_paths:
        img_path = str(img_path)
        
        try:
            if not os.path.isfile(img_path):
                logger.warning(f"Evidence image not found: {img_path}")
                skipped_count += 1
                continue
            
            if not validate_image_path(img_path):
                logger.warning(f"Evidence image path not allowed (security check): {img_path}")
                skipped_count += 1
                continue
            
            doc.add_paragraph()
            doc.add_picture(img_path, width=Inches(5.5))
            doc.add_paragraph()
            added_count += 1
            
        except Exception as e:
            skipped_count += 1
            logger.warning(f"Failed to add evidence image {img_path}: {e}")
    
    return added_count, skipped_count
