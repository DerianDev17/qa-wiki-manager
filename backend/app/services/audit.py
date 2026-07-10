from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_management import UserAuditLog


def log_audit(
    db: Session,
    action: str,
    user_id: Optional[int] = None,
    actor_id: Optional[int] = None,
    details: Optional[dict] = None,
    ip_address: Optional[str] = None
) -> UserAuditLog:
    log = UserAuditLog(
        user_id=user_id,
        action=action,
        actor_id=actor_id,
        details=details or {},
        ip_address=ip_address,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def log_user_login(db: Session, user: User, ip_address: Optional[str] = None):
    user.last_login = datetime.utcnow()
    user.failed_login_attempts = 0
    db.commit()
    return log_audit(
        db,
        action="login",
        user_id=user.id,
        actor_id=user.id,
        details={"username": user.username},
        ip_address=ip_address
    )


def log_user_logout(db: Session, user: User, ip_address: Optional[str] = None):
    return log_audit(
        db,
        action="logout",
        user_id=user.id,
        actor_id=user.id,
        details={"username": user.username},
        ip_address=ip_address
    )


def log_user_created(db: Session, new_user: User, actor: User, ip_address: Optional[str] = None):
    return log_audit(
        db,
        action="created",
        user_id=new_user.id,
        actor_id=actor.id,
        details={
            "username": new_user.username,
            "email": new_user.email,
            "nombre": new_user.nombre,
            "rol": new_user.rol
        },
        ip_address=ip_address
    )


def log_user_updated(db: Session, user: User, actor: User, changes: dict, ip_address: Optional[str] = None):
    return log_audit(
        db,
        action="updated",
        user_id=user.id,
        actor_id=actor.id,
        details={"changes": changes},
        ip_address=ip_address
    )


def log_user_deleted(db: Session, user: User, actor: User, ip_address: Optional[str] = None):
    return log_audit(
        db,
        action="deleted",
        user_id=user.id,
        actor_id=actor.id,
        details={
            "username": user.username,
            "email": user.email,
            "nombre": user.nombre
        },
        ip_address=ip_address
    )


def log_password_changed(db: Session, user: User, actor: User, ip_address: Optional[str] = None):
    return log_audit(
        db,
        action="password_changed",
        user_id=user.id,
        actor_id=actor.id,
        details={},
        ip_address=ip_address
    )