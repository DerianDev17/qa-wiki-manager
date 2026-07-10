import logging
from typing import Optional
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.models import Certification, TestCase
from app.services.docx_generator import sanitize_filename
from app.services.excel_generator import generate_for2_excel
from app.schemas import ExportFor2Request

from .utils import get_default_template_path, _is_path_allowed

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/export/for2/{cert_id}")
def export_for2_certification(
    cert_id: int,
    req: Optional[ExportFor2Request] = None,
    db: Session = Depends(get_db)
):
    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    test_cases = db.query(TestCase).filter(
        TestCase.certification_id == cert_id
    ).order_by(TestCase.case_number).all()

    if not test_cases:
        raise HTTPException(status_code=400, detail="No test cases found")

    template_path = req.template_path if req and req.template_path else None
    if template_path:
        resolved = Path(template_path).resolve()
        if not _is_path_allowed(resolved):
            raise HTTPException(
                status_code=403,
                detail="Template path not allowed"
            )
    if not template_path:
        template_path = get_default_template_path()
    if not template_path or not Path(template_path).exists():
        template_candidates = list(settings.ASSETS_DIR.glob("*FOR-2*.xlsx"))
        template_candidates.extend(settings.ASSETS_DIR.glob("*for2*.xlsx"))
        template_candidates.extend(settings.ASSETS_DIR.glob("*Guion*.xlsx"))
        if template_candidates:
            template_path = str(template_candidates[0])

    if not template_path or not Path(template_path).exists():
        raise HTTPException(
            status_code=400,
            detail="No FOR-2 template found. Upload a template first."
        )

    output_dir = settings.OUTPUT_DIR / "excel" / f"cert_{cert_id}"
    filename = sanitize_filename(f"FOR-2_{cert.name}") + ".xlsx"
    output_path = output_dir / filename

    cert_data = {
        "name": cert.name,
        "environment": cert.environment,
        "version": cert.version,
        "terminal_type": cert.terminal_type,
        "responsible": cert.responsible,
        "created_at": str(cert.created_at) if cert.created_at else "",
        "fecha": "",
    }

    cases_data = [
        {
            "case_number": tc.case_number,
            "prefix": tc.prefix,
            "case_name": tc.case_name or "",
            "req_xml": tc.req_xml or "",
            "resp_xml": tc.resp_xml or "",
            "observations": tc.observations or "",
            "status": tc.status,
        }
        for tc in test_cases
    ]

    try:
        filepath = generate_for2_excel(
            template_path=template_path,
            output_path=output_path,
            cert_data=cert_data,
            test_cases=cases_data,
        )
        return {
            "file_path": filepath,
            "filename": filename,
            "message": f"FOR-2 generado con {len(cases_data)} casos de prueba"
        }
    except Exception as e:
        logger.error(f"Error generating FOR-2: {e}")
        raise HTTPException(status_code=500, detail="Error al generar el formato FOR-2. Intente nuevamente.")
