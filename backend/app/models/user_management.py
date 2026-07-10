from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime

from app.base import Base


class UserAuditLog(Base):
    __tablename__ = "user_audit_log"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(50), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    details = Column(JSON, default=dict)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class UserGroup(Base):
    __tablename__ = "user_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    members = relationship("User", secondary="user_group_members", back_populates="groups")


class UserGroupMember(Base):
    __tablename__ = "user_group_members"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    group_id = Column(Integer, ForeignKey("user_groups.id", ondelete="CASCADE"), primary_key=True)
    added_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(50), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=True)
    link = Column(String(500), nullable=True)
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    permissions = Column(JSON, default=list)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    users = relationship("User", back_populates="role")


# Resource and action constants for permissions
RESOURCES = [
    "users", "roles", "groups",
    "spaces", "pages",
    "cert", "gti_cert",
    "gti_case", "gti_defect",
    "reports", "time", "notifications"
]

ACTIONS = ["create", "read", "edit", "delete", "assign", "approve", "export"]

DEFAULT_ROLES = {
    "super_admin": {
        "description": "Super Administrador - acceso total",
        "permissions": ["*:*"]
    },
    "administrador_qa": {
        "description": "Administrador de QA - gestión completa de certificaciones",
        "permissions": [
            "gti_cert:create", "gti_cert:read", "gti_cert:edit", "gti_cert:delete",
            "gti_case:create", "gti_case:read", "gti_case:edit", "gti_case:delete",
            "gti_defect:create", "gti_defect:read", "gti_defect:edit", "gti_defect:delete",
            "reports:read", "reports:export",
            "users:read"
        ]
    },
    "tester_qa": {
        "description": "Tester QA - ejecuta pruebas",
        "permissions": [
            "gti_cert:read", "gti_cert:assign",
            "gti_case:create", "gti_case:read", "gti_case:edit",
            "gti_defect:create", "gti_defect:read", "gti_defect:edit",
            "reports:read"
        ]
    },
    "responsable_funcional": {
        "description": "Responsable Funcional - solo vista",
        "permissions": [
            "gti_cert:read",
            "gti_case:read",
            "gti_defect:read",
            "reports:read"
        ]
    },
    "solicitante": {
        "description": "Solicitante - crea solicitudes",
        "permissions": [
            "gti_cert:create", "gti_cert:read"
        ]
    },
    "seguridad_informacion": {
        "description": "Seguridad de la Información - solo vista",
        "permissions": [
            "gti_cert:read",
            "reports:read"
        ]
    },
    "gerente_produccion": {
        "description": "Gerente de Producción - solo vista y reportes",
        "permissions": [
            "gti_cert:read",
            "reports:read", "reports:export"
        ]
    },
    "administrador_app": {
        "description": "Administrador de la App - gestión de usuarios",
        "permissions": [
            "users:create", "users:read", "users:edit", "users:delete",
            "roles:read", "roles:edit",
            "groups:create", "groups:read", "groups:edit", "groups:delete",
            "gti_cert:read",
            "reports:read"
        ]
    }
}