from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, select

from app.database import get_db
from app.models import Certification, TestCase, CaseStatus
from app.schemas import (
    Certification as CertSchema, CertificationCreate, CertificationUpdate,
    CertificationWithStats, ImportExcelResponse, ColumnAnalysis,
)
from app.services.excel_importer import import_test_cases_from_excel, analyze_columns
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/certifications", tags=["certifications"])


@router.get("/", response_model=List[CertificationWithStats])
def get_certifications(
    space_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Certification)
    
    if space_id is not None:
        query = query.filter(Certification.space_id == space_id)
    
    certifications = query.order_by(Certification.created_at.desc()).all()
    
    result = []
    for cert in certifications:
        stats = db.query(
            TestCase.status,
            func.count(TestCase.id).label("count")
        ).filter(
            TestCase.certification_id == cert.id
        ).group_by(TestCase.status).all()
        
        stats_dict = {s.status: s.count for s in stats}
        
        cert_with_stats = CertificationWithStats.model_validate(cert)
        cert_with_stats.total_cases = sum(stats_dict.values())
        cert_with_stats.approved_cases = stats_dict.get(CaseStatus.APPROVED.value, 0)
        cert_with_stats.pending_cases = stats_dict.get(CaseStatus.PENDING.value, 0)
        cert_with_stats.in_progress_cases = stats_dict.get(CaseStatus.IN_PROGRESS.value, 0)
        cert_with_stats.rejected_cases = stats_dict.get(CaseStatus.REJECTED.value, 0)
        
        result.append(cert_with_stats)
    
    return result


@router.get("/{cert_id}", response_model=CertSchema)
def get_certification(cert_id: int, db: Session = Depends(get_db)):
    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    return cert


@router.post("/", response_model=CertSchema, status_code=status.HTTP_201_CREATED)
def create_certification(cert: CertificationCreate, db: Session = Depends(get_db)):
    db_cert = Certification(**cert.model_dump())
    db.add(db_cert)
    db.commit()
    db.refresh(db_cert)
    return db_cert


@router.put("/{cert_id}", response_model=CertSchema)
def update_certification(cert_id: int, cert: CertificationUpdate, db: Session = Depends(get_db)):
    db_cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not db_cert:
        raise HTTPException(status_code=404, detail="Certification not found")
    
    update_data = cert.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_cert, key, value)
    
    db.commit()
    db.refresh(db_cert)
    return db_cert


@router.delete("/{cert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_certification(cert_id: int, db: Session = Depends(get_db)):
    db_cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not db_cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    db.delete(db_cert)
    db.commit()


@router.post("/import-excel/analyze", response_model=List[List[ColumnAnalysis]])
async def analyze_import_file(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos Excel (.xlsx, .xls)")

    try:
        file_content = await file.read()
        columns_by_sheet = analyze_columns(file_content)

        sheets = {}
        for col in columns_by_sheet:
            sheet = col["sheet"]
            if sheet not in sheets:
                sheets[sheet] = []
            sheets[sheet].append(ColumnAnalysis(**col))

        return list(sheets.values())
    except Exception as e:
        logger.error(f"Error analyzing Excel: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al analizar el archivo. Verifique el formato e intente nuevamente.")


@router.post("/{cert_id}/import-excel", response_model=ImportExcelResponse)
async def import_excel(
    cert_id: int,
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Query(None, description="JSON dict mapping column_index->field"),
    prefix: str = Query("", description="Default prefix for imported cases"),
    db: Session = Depends(get_db)
):
    cert = db.query(Certification).filter(Certification.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos Excel (.xlsx, .xls)")

    try:
        file_content = await file.read()

        parsed_mapping = None
        if column_mapping:
            import json
            raw = json.loads(column_mapping)
            parsed_mapping = {int(k): v for k, v in raw.items()}

        created_count, sheet_names = import_test_cases_from_excel(
            db, cert_id, file_content,
            column_mapping=parsed_mapping,
            default_prefix=prefix,
        )

        logger.info(f"Imported {created_count} test cases from Excel for certification {cert_id}")

        return ImportExcelResponse(
            created=created_count,
            sheets=sheet_names,
            message=f"Se importaron {created_count} casos de prueba desde {len(sheet_names)} hojas"
        )
    except Exception as e:
        logger.error(f"Error importing Excel: {str(e)}")
        raise HTTPException(status_code=500, detail="Error al procesar el archivo. Verifique el formato e intente nuevamente.")
