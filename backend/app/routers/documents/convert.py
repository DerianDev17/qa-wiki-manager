import logging
import tempfile
import shutil
from typing import List, Optional
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.services.docx_generator import sanitize_filename
from app.services.pdf_service import convert_docx_to_pdf, convert_batch, is_libreoffice_available

from .utils import _is_path_allowed

router = APIRouter()
logger = logging.getLogger(__name__)


class ConvertResponse(BaseModel):
    success: List[str]
    errors: List[str]
    message: str


class ConvertUploadResponse(BaseModel):
    success: List[str]
    errors: List[str]
    message: str
    download_urls: List[str]


def _resolve_output_dir(output_dir: Optional[str], default: Path) -> Path:
    output_path = Path(output_dir) if output_dir else default
    if not _is_path_allowed(output_path):
        logger.warning(f"Unauthorized conversion output directory: {output_path}")
        raise HTTPException(status_code=403, detail="Output directory not allowed")
    return output_path


@router.post("/convert/pdf", response_model=ConvertResponse)
def convert_to_pdf(
    docx_path: str,
    output_dir: Optional[str] = None
):
    docx_file = Path(docx_path)

    if not _is_path_allowed(docx_file):
        logger.warning(f"Unauthorized conversion attempt: {docx_path}")
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    if not docx_file.exists():
        raise HTTPException(
            status_code=404,
            detail="DOCX file not found"
        )

    if not is_libreoffice_available():
        raise HTTPException(
            status_code=503,
            detail="LibreOffice not installed. PDF conversion is unavailable."
        )

    output_path = _resolve_output_dir(output_dir, settings.OUTPUT_DIR / "pdf")

    try:
        pdf_path = convert_docx_to_pdf(docx_file, output_path)
        logger.info(f"PDF converted: {docx_path} -> {pdf_path}")

        return ConvertResponse(
            success=[pdf_path],
            errors=[],
            message=f"Converted to PDF: {pdf_path}"
        )
    except Exception as e:
        logger.error(f"PDF conversion failed: {e}")
        return ConvertResponse(
            success=[],
            errors=[str(e)],
            message=f"Conversion failed: {str(e)}"
        )


@router.post("/convert/batch", response_model=ConvertResponse)
def convert_batch_to_pdf(docx_paths: List[str], output_dir: Optional[str] = None):
    if not is_libreoffice_available():
        raise HTTPException(
            status_code=503,
            detail="LibreOffice not installed. PDF conversion is unavailable."
        )

    validated_paths = []
    for path in docx_paths:
        p = Path(path)
        if _is_path_allowed(p) and p.exists():
            validated_paths.append(path)
        else:
            logger.warning(f"Skipping unauthorized path: {path}")

    if not validated_paths:
        return ConvertResponse(
            success=[],
            errors=["No valid files to convert"],
            message="No valid files to convert"
        )

    output_path = _resolve_output_dir(output_dir, settings.OUTPUT_DIR / "pdf")

    success, errors = convert_batch(validated_paths, output_path)

    return ConvertResponse(
        success=success,
        errors=errors,
        message=f"Converted {len(success)} files, {len(errors)} errors"
    )


@router.post("/convert/upload", response_model=ConvertUploadResponse)
async def convert_upload_file(
    file: UploadFile = File(...),
    output_dir: Optional[str] = Query(None),
):
    if not file.filename or not file.filename.lower().endswith(".docx"):
        raise HTTPException(status_code=400, detail="Only .docx files are allowed")

    if not is_libreoffice_available():
        raise HTTPException(status_code=503, detail="LibreOffice not installed")

    content = await file.read()
    tmp_dir = Path(tempfile.mkdtemp())
    docx_path = tmp_dir / sanitize_filename(file.filename)
    docx_path.write_bytes(content)

    output_path = _resolve_output_dir(output_dir, settings.OUTPUT_DIR / "pdf")
    output_path.mkdir(parents=True, exist_ok=True)

    try:
        pdf_path = convert_docx_to_pdf(docx_path, output_path)
        pdf_filename = Path(pdf_path).name
        download_url = f"/api/documents/download/{pdf_path}"

        return ConvertUploadResponse(
            success=[pdf_path],
            errors=[],
            message=f"Converted: {file.filename} \u2192 {pdf_filename}",
            download_urls=[download_url],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno de conversion. Intente nuevamente.")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@router.post("/convert/upload-folder", response_model=ConvertUploadResponse)
async def convert_upload_folder(
    files: List[UploadFile] = File(...),
    output_dir: Optional[str] = Query(None),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    if not is_libreoffice_available():
        raise HTTPException(status_code=503, detail="LibreOffice not installed")

    output_path = _resolve_output_dir(output_dir, settings.OUTPUT_DIR / "pdf")
    output_path.mkdir(parents=True, exist_ok=True)

    tmp_dir = Path(tempfile.mkdtemp())
    docx_paths = []
    success = []
    errors = []
    download_urls = []

    try:
        for f in files:
            if not f.filename or not f.filename.lower().endswith(".docx"):
                errors.append(f"{f.filename or 'unknown'}: Not a .docx file")
                continue
            content = await f.read()
            fp = tmp_dir / sanitize_filename(f.filename)
            fp.write_bytes(content)
            docx_paths.append(fp)

        for fp in docx_paths:
            try:
                pdf_path = convert_docx_to_pdf(fp, output_path)
                success.append(pdf_path)
                download_urls.append(f"/api/documents/download/{pdf_path}")
            except Exception as e:
                errors.append(f"{fp.name}: {str(e)}")

        msg = f"Converted {len(success)} files"
        if errors:
            msg += f", {len(errors)} errors"

        return ConvertUploadResponse(
            success=success,
            errors=errors,
            message=msg,
            download_urls=download_urls,
        )
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@router.post("/convert/certification/{cert_id}", response_model=ConvertUploadResponse)
def convert_cert_to_pdf(
    cert_id: int,
    output_dir: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    from app.models import Certification

    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    if not is_libreoffice_available():
        raise HTTPException(status_code=503, detail="LibreOffice not installed")

    docx_dir = settings.OUTPUT_DIR / "docx" / f"cert_{cert_id}"
    if not docx_dir.exists():
        raise HTTPException(status_code=404, detail="No generated DOCX files found for this certification")

    docx_files = sorted(docx_dir.glob("*.docx"))
    if not docx_files:
        raise HTTPException(status_code=404, detail="No .docx files found in certification output")

    output_path = _resolve_output_dir(output_dir, settings.OUTPUT_DIR / "pdf" / f"cert_{cert_id}")
    output_path.mkdir(parents=True, exist_ok=True)

    success = []
    errors = []
    download_urls = []

    for fp in docx_files:
        try:
            pdf_path = convert_docx_to_pdf(fp, output_path)
            success.append(pdf_path)
            download_urls.append(f"/api/documents/download/{pdf_path}")
        except Exception as e:
            errors.append(f"{fp.name}: {str(e)}")

    msg = f"Converted {len(success)} files from certification '{cert.name}'"
    if errors:
        msg += f", {len(errors)} errors"

    return ConvertUploadResponse(
        success=success,
        errors=errors,
        message=msg,
        download_urls=download_urls,
    )
