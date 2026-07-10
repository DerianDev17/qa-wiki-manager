from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import datetime
import os
from pathlib import Path

from app.database import get_db
from app.models import Space, Page, SpaceMember, SpaceActivity, GtiCertification
from app.models.user import User
from app.config import settings
from app.schemas import Space as SpaceSchema, SpaceCreate, SpaceUpdate
from app.routers.auth import get_current_active_user


class BulkDeleteRequest(BaseModel):
    ids: List[int]

router = APIRouter(prefix="/api/spaces", tags=["spaces"])


def _space_to_response(space: Space) -> dict:
    return {
        "id": space.id,
        "key": space.key,
        "name": space.name,
        "description": space.description,
        "icon": space.icon,
        "color": space.color,
        "is_public": space.is_public,
        "status": space.status,
        "owner_id": space.owner_id,
        "owner_name": space.owner.nombre if space.owner else None,
        "start_date": space.start_date,
        "end_date": space.end_date,
        "tags": space.tags or [],
        "banner_url": space.banner_url,
        "created_at": space.created_at.isoformat() if space.created_at else "",
        "updated_at": space.updated_at.isoformat() if space.updated_at else "",
    }


@router.get("/")
def get_spaces(
    include_archived: bool = Query(False),
    db: Session = Depends(get_db),
):
    query = db.query(Space).order_by(Space.created_at.desc())
    if not include_archived:
        query = query.filter(Space.status != "archived")
    return [_space_to_response(s) for s in query.all()]


@router.get("/{space_id}")
def get_space(space_id: int, db: Session = Depends(get_db)):
    space = db.query(Space).filter(Space.id == space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    return _space_to_response(space)


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_space(
    space: SpaceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    existing = db.query(Space).filter(Space.key == space.key).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Space with key '{space.key}' already exists"
        )

    payload = space.model_dump()
    if not payload.get("owner_id"):
        payload["owner_id"] = current_user.id

    db_space = Space(**payload)
    db.add(db_space)
    db.commit()
    db.refresh(db_space)
    return _space_to_response(db_space)


@router.put("/{space_id}")
def update_space(
    space_id: int,
    space_data: SpaceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    db_space = db.query(Space).filter(Space.id == space_id).first()
    if not db_space:
        raise HTTPException(status_code=404, detail="Space not found")

    if not current_user.super_admin and db_space.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el owner o super_admin puede editar este espacio")

    update_data = space_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_space, key, value)

    db.commit()
    db.refresh(db_space)
    return _space_to_response(db_space)


@router.post("/bulk-delete", status_code=status.HTTP_200_OK)
def bulk_delete_spaces(data: BulkDeleteRequest, db: Session = Depends(get_db)):
    deleted = 0
    not_found = []
    for sid in data.ids:
        space = db.query(Space).filter(Space.id == sid).first()
        if not space:
            not_found.append(sid)
        else:
            db.delete(space)
            deleted += 1
    db.commit()
    return {"deleted": deleted, "not_found": not_found}


@router.delete("/{space_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_space(
    space_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    db_space = db.query(Space).filter(Space.id == space_id).first()
    if not db_space:
        raise HTTPException(status_code=404, detail="Space not found")

    if not current_user.super_admin and db_space.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el owner o super_admin puede eliminar este espacio")

    db.delete(db_space)
    db.commit()


# ─── Space Members ────────────────────────────────────────────

class MemberResponse(BaseModel):
    id: int
    space_id: int
    user_name: str
    user_role: str
    added_by: Optional[str] = None
    created_at: Optional[datetime] = None


class MemberCreate(BaseModel):
    user_name: str
    user_role: str = "tester_qa"


@router.get("/{space_id}/members", response_model=List[MemberResponse])
def list_members(space_id: int, db: Session = Depends(get_db)):
    return db.query(SpaceMember).filter(SpaceMember.space_id == space_id).order_by(SpaceMember.created_at.desc()).all()


@router.post("/{space_id}/members", response_model=MemberResponse, status_code=status.HTTP_201_CREATED)
def add_member(space_id: int, data: MemberCreate, db: Session = Depends(get_db)):
    space = db.query(Space).filter(Space.id == space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    member = SpaceMember(space_id=space_id, user_name=data.user_name, user_role=data.user_role)
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.delete("/{space_id}/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(space_id: int, member_id: int, db: Session = Depends(get_db)):
    member = db.query(SpaceMember).filter(SpaceMember.id == member_id, SpaceMember.space_id == space_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(member)
    db.commit()


# ─── Space Activities ─────────────────────────────────────────

class ActivityResponse(BaseModel):
    id: int
    space_id: int
    user_name: str
    action: str
    target_type: Optional[str] = None
    target_id: Optional[int] = None
    description: Optional[str] = None
    created_at: Optional[datetime] = None


class ActivityCreate(BaseModel):
    user_name: str
    action: str
    target_type: Optional[str] = None
    target_id: Optional[int] = None
    description: Optional[str] = None


@router.get("/{space_id}/activities", response_model=List[ActivityResponse])
def list_activities(space_id: int, limit: int = Query(50, le=200), db: Session = Depends(get_db)):
    return db.query(SpaceActivity).filter(SpaceActivity.space_id == space_id).order_by(SpaceActivity.created_at.desc()).limit(limit).all()


@router.get("/{space_id}/derived-members", response_model=List[dict])
def get_derived_members(space_id: int, db: Session = Depends(get_db)):
    certs = db.query(GtiCertification).filter(GtiCertification.space_id == space_id).all()
    members_map: dict[str, str] = {}
    for cert in certs:
        if cert.administrador_qa:
            members_map[cert.administrador_qa] = "administrador_qa"
        if cert.tester_qa:
            members_map[cert.tester_qa] = "tester_qa"
        if cert.tester_qa_list:
            for t in cert.tester_qa_list:
                if t:
                    members_map[t] = "tester_qa"
    return [{"user_name": k, "user_role": v} for k, v in members_map.items()]


# ─── Banner Upload ──────────────────────────────────────────────

@router.post("/{space_id}/banner")
def upload_banner(
    space_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    space = db.query(Space).filter(Space.id == space_id).first()
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    if not current_user.super_admin and space.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el owner o super_admin puede modificar este espacio")

    uploads_dir = settings.UPLOADS_DIR / "spaces" / str(space_id)
    uploads_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(file.filename or "banner").suffix or ".png"
    filename = f"banner{ext}"
    file_path = uploads_dir / filename
    with open(file_path, "wb") as f:
        f.write(file.file.read())

    space.banner_url = f"/uploads/spaces/{space_id}/{filename}"
    db.commit()
    db.refresh(space)
    return _space_to_response(space)
