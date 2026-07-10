from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, VALID_ROLES
from app.routers.auth import require_super_admin, get_current_active_user, hash_password
from app.services.audit import log_user_created, log_user_updated, log_user_deleted
from app.services.notifications import create_notification

router = APIRouter(prefix="/api/users", tags=["users"])


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    nombre: str
    rol: str = "tester_qa"


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    nombre: Optional[str] = None
    rol: Optional[str] = None
    activo: Optional[bool] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    nombre: str
    rol: str
    activo: bool
    super_admin: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    action: str
    actor_id: Optional[int]
    details: dict
    ip_address: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class GroupCreate(BaseModel):
    name: str
    description: Optional[str] = None


class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class GroupResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationResponse(BaseModel):
    id: int
    type: str
    title: str
    message: Optional[str]
    link: Optional[str]
    read: bool
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/", response_model=list[UserResponse])
async def list_users(
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
    search: Optional[str] = Query(None),
    rol: Optional[str] = Query(None),
    activo: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    query = db.query(User)

    if search:
        query = query.filter(
            (User.username.ilike(f"%{search}%")) |
            (User.email.ilike(f"%{search}%")) |
            (User.nombre.ilike(f"%{search}%"))
        )

    if rol:
        query = query.filter(User.rol == rol)

    if activo is not None:
        query = query.filter(User.activo == activo)

    total = query.count()
    users = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return [UserResponse.model_validate(u) for u in users]


@router.post("/", response_model=UserResponse)
async def create_user(
    request: UserCreate,
    req: Request,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(User).filter(User.username == request.username).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists",
        )

    existing_email = db.query(User).filter(User.email == request.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    if request.rol not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {VALID_ROLES}",
        )

    user = User(
        username=request.username,
        email=request.email,
        password_hash=hash_password(request.password),
        nombre=request.nombre,
        rol=request.rol,
        activo=True,
        super_admin=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_user_created(db, user, current_user, req.client.host if req.client else None)

    return UserResponse.model_validate(user)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    if current_user.id != user_id and not current_user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return UserResponse.model_validate(user)


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    request: UserUpdate,
    req: Request,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    changes = {}

    if request.email:
        existing = db.query(User).filter(User.email == request.email, User.id != user_id).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered to another user",
            )
        changes["email"] = {"old": user.email, "new": request.email}
        user.email = request.email

    if request.nombre:
        changes["nombre"] = {"old": user.nombre, "new": request.nombre}
        user.nombre = request.nombre

    if request.rol:
        if request.rol not in VALID_ROLES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid role. Must be one of: {VALID_ROLES}",
            )
        changes["rol"] = {"old": user.rol, "new": request.rol}
        user.rol = request.rol

    if request.activo is not None:
        if user.super_admin:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate a super admin",
            )
        changes["activo"] = {"old": user.activo, "new": request.activo}
        user.activo = request.activo

    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)

    if changes:
        log_user_updated(db, user, current_user, changes, req.client.host if req.client else None)

    return UserResponse.model_validate(user)


@router.delete("/{user_id}")
async def delete_user(
    user_id: int,
    req: Request,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a super admin",
        )

    log_user_deleted(db, user, current_user, req.client.host if req.client else None)

    db.delete(user)
    db.commit()

    return {"message": "User deleted successfully"}


@router.post("/{user_id}/change-password")
async def change_user_password(
    user_id: int,
    new_password: str,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if len(new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 6 characters",
        )

    user.password_hash = hash_password(new_password)
    user.updated_at = datetime.utcnow()
    db.commit()

    return {"message": "User password changed successfully"}


@router.get("/audit/log", response_model=list[AuditLogResponse])
async def get_audit_log(
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
    user_id: Optional[int] = Query(None),
    action: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100)
):
    from app.models.user_management import UserAuditLog

    query = db.query(UserAuditLog)

    if user_id:
        query = query.filter(UserAuditLog.user_id == user_id)

    if action:
        query = query.filter(UserAuditLog.action == action)

    logs = query.order_by(UserAuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return [AuditLogResponse.model_validate(log) for log in logs]


@router.get("/notifications/", response_model=list[NotificationResponse])
async def get_my_notifications(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
    unread_only: bool = Query(False)
):
    from app.models.user_management import Notification

    query = db.query(Notification).filter(Notification.user_id == current_user.id)

    if unread_only:
        query = query.filter(Notification.read == False)

    notifications = query.order_by(Notification.created_at.desc()).limit(50).all()

    return [NotificationResponse.model_validate(n) for n in notifications]


@router.get("/notifications/unread-count")
async def get_unread_count(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    from app.models.user_management import Notification

    count = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).count()

    return {"count": count}


@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    from app.models.user_management import Notification

    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )

    notification.read = True
    db.commit()

    return {"message": "Notification marked as read"}


@router.post("/notifications/read-all")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    from app.models.user_management import Notification

    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).update({"read": True})

    db.commit()

    return {"message": "All notifications marked as read"}