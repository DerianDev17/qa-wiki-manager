import logging
import json
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.models import ExcelTemplate
from app.schemas import ExcelTemplate as ExcelTemplateSchema
from app.schemas import ExcelTemplateCreate, ExcelTemplateUpdate
from app.services.docx_generator import sanitize_filename

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/templates", tags=["templates"])


@router.get("/excel", response_model=List[ExcelTemplateSchema])
def get_excel_templates(
    form_type: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(ExcelTemplate)
    if form_type:
        query = query.filter(ExcelTemplate.form_type == form_type)
    return query.order_by(ExcelTemplate.name).all()


@router.get("/excel/{template_id}", response_model=ExcelTemplateSchema)
def get_excel_template(template_id: int, db: Session = Depends(get_db)):
    tmpl = db.query(ExcelTemplate).filter(ExcelTemplate.id == template_id).first()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    return tmpl


@router.post("/excel", response_model=ExcelTemplateSchema, status_code=status.HTTP_201_CREATED)
async def create_excel_template(
    name: str = Query(...),
    description: Optional[str] = Query(None),
    form_type: str = Query("FOR-2"),
    token_mapping: Optional[str] = Query(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    existing = db.query(ExcelTemplate).filter(ExcelTemplate.name == name).first()
    if existing:
        raise HTTPException(status_code=400, detail="A template with this name already exists")

    if not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx files are allowed")

    safe_filename = sanitize_filename(f"{name}_{file.filename}")
    file_path = settings.ASSETS_DIR / "excel_templates" / safe_filename
    file_path.parent.mkdir(parents=True, exist_ok=True)

    content = await file.read()
    file_path.write_bytes(content)

    parsed_mapping = None
    if token_mapping:
        try:
            parsed_mapping = json.loads(token_mapping)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid token_mapping JSON")

    db_tmpl = ExcelTemplate(
        name=name,
        description=description,
        form_type=form_type,
        file_path=str(file_path),
        token_mapping=json.dumps(parsed_mapping) if parsed_mapping else None,
    )
    db.add(db_tmpl)
    db.commit()
    db.refresh(db_tmpl)
    return db_tmpl


@router.put("/excel/{template_id}", response_model=ExcelTemplateSchema)
def update_excel_template(
    template_id: int,
    data: ExcelTemplateUpdate,
    db: Session = Depends(get_db)
):
    tmpl = db.query(ExcelTemplate).filter(ExcelTemplate.id == template_id).first()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    update_data = data.model_dump(exclude_unset=True)
    if "token_mapping" in update_data and update_data["token_mapping"] is not None:
        update_data["token_mapping"] = json.dumps(update_data["token_mapping"])

    for key, value in update_data.items():
        setattr(tmpl, key, value)

    db.commit()
    db.refresh(tmpl)
    return tmpl


@router.delete("/excel/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_excel_template(template_id: int, db: Session = Depends(get_db)):
    tmpl = db.query(ExcelTemplate).filter(ExcelTemplate.id == template_id).first()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    file_path = Path(tmpl.file_path)
    if file_path.exists():
        file_path.unlink()

    db.delete(tmpl)
    db.commit()
