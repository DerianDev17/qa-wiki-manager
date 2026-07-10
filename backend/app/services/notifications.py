from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.models.user_management import Notification


def create_notification(
    db: Session,
    user_id: int,
    type: str,
    title: str,
    message: str,
    link: Optional[str] = None
) -> Notification:
    notification = Notification(
        user_id=user_id,
        type=type,
        title=title,
        message=message,
        link=link,
        read=False
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification


def notify_assignment(db: Session, user_id: int, certification_name: str, certification_id: int):
    return create_notification(
        db,
        user_id=user_id,
        type="assignment",
        title="Nueva asignación",
        message=f'Te han asignado a la certificación "{certification_name}"',
        link=f"/certifications/{certification_id}"
    )


def notify_status_change(db: Session, user_id: int, certification_name: str, certification_id: int, new_status: str):
    return create_notification(
        db,
        user_id=user_id,
        type="status_change",
        title="Cambio de estado",
        message=f'La certificación "{certification_name}" cambió a {new_status}',
        link=f"/certifications/{certification_id}"
    )


def notify_comment(db: Session, user_id: int, certification_name: str, certification_id: int, commenter: str):
    return create_notification(
        db,
        user_id=user_id,
        type="comment",
        title="Nuevo comentario",
        message=f'{commenter} comentó en "{certification_name}"',
        link=f"/certifications/{certification_id}"
    )


def notify_defect_created(db: Session, user_id: int, defect_identifier: str, certification_name: str, certification_id: int):
    return create_notification(
        db,
        user_id=user_id,
        type="defect",
        title="Nuevo defecto",
        message=f'Defecto {defect_identifier} en "{certification_name}"',
        link=f"/certifications/{certification_id}/defectos/nuevo"
    )


def notify_defect_closed(db: Session, user_id: int, defect_identifier: str, certification_name: str, certification_id: int):
    return create_notification(
        db,
        user_id=user_id,
        type="defect",
        title="Defecto cerrado",
        message=f'Defecto {defect_identifier} fue cerrado en "{certification_name}"',
        link=f"/certifications/{certification_id}"
    )


def notify_certification_complete(db: Session, user_id: int, certification_name: str, certification_id: int, result: str):
    return create_notification(
        db,
        user_id=user_id,
        type="certification_complete",
        title="Certificación completada",
        message=f'La certificación "{certification_name}" fue {result}',
        link=f"/certifications/{certification_id}"
    )