import os
import uuid
import logging
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.config import settings
from app.database import get_db
from app.models import Evidence, TestCase
from app.schemas import Evidence as EvidenceSchema, EvidenceCreate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/evidence", tags=["evidence"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".doc", ".docx"}
MAX_FILE_SIZE = 10 * 1024 * 1024

MIME_SIGNATURES = {
    ".jpg": [b"\xff\xd8\xff"],
    ".jpeg": [b"\xff\xd8\xff"],
    ".png": [b"\x89PNG\r\n\x1a\n"],
    ".gif": [b"GIF87a", b"GIF89a"],
    ".pdf": [b"%PDF"],
    ".docx": [b"PK\x03\x04"],
    ".doc": [b"\xd0\xcf\x11\xe0"],
}


def validate_file(file: UploadFile) -> None:
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )


def get_evidence_dir() -> Path:
    evidence_dir = Path(settings.OUTPUT_DIR) / "evidence"
    evidence_dir.mkdir(parents=True, exist_ok=True)
    return evidence_dir


@router.get("/", response_model=List[EvidenceSchema])
def get_evidence(
    test_case_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Evidence)
    if test_case_id:
        query = query.filter(Evidence.test_case_id == test_case_id)
    return query.order_by(Evidence.created_at.desc()).all()


@router.post("/", response_model=EvidenceSchema, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    test_case_id: int = Query(...),
    file: UploadFile = File(...),
    notes: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    test_case = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    
    validate_file(file)
    
    file_ext = Path(file.filename).suffix.lower()
    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    evidence_dir = get_evidence_dir()
    file_path = evidence_dir / unique_filename
    
    try:
        content = await file.read()
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File too large. Max 10MB")
        
        if file_ext in MIME_SIGNATURES:
            header = content[:8]
            if not any(header.startswith(sig) for sig in MIME_SIGNATURES[file_ext]):
                raise HTTPException(status_code=400, detail="File content does not match its extension")
        
        with open(file_path, "wb") as f:
            f.write(content)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error saving evidence file: {e}")
        raise HTTPException(status_code=500, detail="Error saving file")
    
    evidence = Evidence(
        test_case_id=test_case_id,
        file_path=unique_filename,
        file_name=file.filename,
        file_type=file_ext,
        notes=notes
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)
    
    logger.info(f"Evidence uploaded: {file.filename} for test case {test_case_id}")
    return evidence


@router.get("/{evidence_id}", response_model=EvidenceSchema)
def get_evidence_by_id(evidence_id: int, db: Session = Depends(get_db)):
    evidence = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
    return evidence


@router.delete("/{evidence_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_evidence(evidence_id: int, db: Session = Depends(get_db)):
    evidence = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
    
    evidence_dir = get_evidence_dir()
    full_path = (evidence_dir / evidence.file_path).resolve()
    if evidence_dir.resolve() in full_path.parents or full_path == evidence_dir.resolve():
        try:
            if full_path.exists():
                full_path.unlink()
        except Exception as e:
            logger.warning(f"Could not delete file: {e}")
    
    db.delete(evidence)
    db.commit()
    
    logger.info(f"Evidence {evidence_id} deleted")
    return None


@router.get("/test-case/{test_case_id}/count")
def get_evidence_count(test_case_id: int, db: Session = Depends(get_db)):
    count = db.query(func.count(Evidence.id)).filter(
        Evidence.test_case_id == test_case_id
    ).scalar()
    return {"count": count}


@router.get("/files/{filename:path}")
def serve_evidence_file(filename: str):
    evidence_dir = get_evidence_dir()
    file_path = (evidence_dir / filename).resolve()
    if not file_path.is_relative_to(evidence_dir.resolve()):
        raise HTTPException(status_code=403, detail="Access denied")
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)
