import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.models import Certification, TestCase, Evidence
from app.services.docx_generator import generate_single_docx, generate_batch
from app.schemas import GenerateResponse

from .utils import get_default_template_path, _is_path_allowed, validate_template_upload

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/template/check")
def check_template():
    from app.services.pdf_service import is_libreoffice_available
    template_path = get_default_template_path()
    return {
        "template_exists": template_path is not None,
        "libreoffice_available": is_libreoffice_available()
    }


@router.post("/upload-template")
async def upload_template(file: UploadFile = File(...)):
    content = await file.read()
    safe_filename = validate_template_upload(file.filename, content)

    file_path = settings.ASSETS_DIR / safe_filename
    if not _is_path_allowed(file_path):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    file_path.write_bytes(content)
    logger.info(f"Template uploaded: {safe_filename}, size={len(content)}")

    return {
        "filename": safe_filename,
        "size": len(content)
    }


@router.post("/generate/certification/{cert_id}", response_model=GenerateResponse)
def generate_for_certification(
    cert_id: int,
    use_template: bool = True,
    db: Session = Depends(get_db)
):
    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    test_cases = db.query(TestCase).filter(
        TestCase.certification_id == cert_id
    ).order_by(TestCase.case_number).all()

    if not test_cases:
        return GenerateResponse(
            success=0,
            errors=0,
            files=[],
            message="No test cases found for this certification"
        )

    template_path = get_default_template_path() if use_template else None
    output_dir = settings.OUTPUT_DIR / "docx" / f"cert_{cert_id}"

    cert_data = {
        "name": cert.name,
        "environment": cert.environment,
        "version": cert.version,
        "terminal_type": cert.terminal_type,
        "responsible": cert.responsible,
        "created_at": str(cert.created_at) if cert.created_at else "",
    }

    success = 0
    errors = 0
    files = []

    for case in test_cases:
        try:
            evidence_images = db.query(Evidence.file_path).filter(
                Evidence.test_case_id == case.id
            ).all()
            image_paths = [e[0] for e in evidence_images if e[0]]

            filepath = generate_single_docx(
                case_id=case.case_number,
                prefix=case.prefix,
                output_dir=output_dir,
                template_path=template_path,
                cert_data=cert_data,
                req_xml=case.req_xml or "",
                resp_xml=case.resp_xml or "",
                observations=case.observations or "",
                evidence_images=image_paths
            )
            files.append(filepath)
            success += 1
        except Exception as e:
            logger.error(f"Error generating DOCX for case {case.case_number}: {e}")
            errors += 1

    return GenerateResponse(
        success=success,
        errors=errors,
        files=files,
        message=f"Generated {success} documents, {errors} errors"
    )


@router.post("/generate/batch", response_model=GenerateResponse)
def generate_batch_documents(
    prefix: str,
    count: int,
    digits: int = 4,
    project_name: str = "Project",
    environment: str = "QA",
    version: str = "1.0",
    terminal_type: str = "ATM/VTS",
    responsible: str = "QA",
    use_template: bool = True,
    db: Session = Depends(get_db)
):
    template_path = get_default_template_path() if use_template else None
    output_dir = settings.OUTPUT_DIR / "docx" / f"batch_{prefix}"

    cert_data = {
        "name": project_name,
        "environment": environment,
        "version": version,
        "terminal_type": terminal_type,
        "responsible": responsible,
    }

    created, errors, files = generate_batch(
        prefix=prefix,
        count=count,
        digits=digits,
        output_dir=output_dir,
        template_path=template_path,
        cert_data=cert_data
    )

    return GenerateResponse(
        success=created,
        errors=errors,
        files=files,
        message=f"Generated {created} documents, {errors} errors"
    )


@router.get("/list-docx/{cert_id}")
def list_cert_docx(cert_id: int, db: Session = Depends(get_db)):
    from pydantic import BaseModel

    class DocxFileInfo(BaseModel):
        filename: str
        size: int

    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    docx_dir = settings.OUTPUT_DIR / "docx" / f"cert_{cert_id}"
    if not docx_dir.exists():
        return []

    files = []
    for f in sorted(docx_dir.glob("*.docx")):
        files.append(DocxFileInfo(
            filename=f.name,
            size=f.stat().st_size,
        ))
    return files
