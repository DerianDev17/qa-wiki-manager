from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

from app.base import Base


VALID_ROLES = [
    "administrador_qa",
    "tester_qa",
    "responsable_funcional",
    "solicitante",
    "seguridad_informacion",
    "gerente_produccion",
    "administrador_app",
]


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    nombre = Column(String(255), nullable=False)
    rol = Column(String(50), nullable=False, default="tester_qa")
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="SET NULL"), nullable=True)
    activo = Column(Boolean, default=False)
    super_admin = Column(Boolean, default=False)
    last_login = Column(DateTime, nullable=True)
    failed_login_attempts = Column(Integer, default=0)
    locked_until = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    groups = relationship("UserGroup", secondary="user_group_members", back_populates="members")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    role = relationship("Role", back_populates="users")