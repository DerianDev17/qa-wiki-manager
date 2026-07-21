from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, UniqueConstraint, JSON
from sqlalchemy.orm import relationship, backref
from datetime import datetime
import enum
from sqlalchemy import Index

from app.models.user import User, VALID_ROLES
from app.models.user_management import UserAuditLog, UserGroup, UserGroupMember, Notification, Role, RESOURCES, ACTIONS, DEFAULT_ROLES
from app.base import Base


class CaseStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    APPROVED = "approved"
    REJECTED = "rejected"
    BLOCKED = "blocked"


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class TaskPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


VALID_STATUSES = [s.value for s in CaseStatus]


class Space(Base):
    __tablename__ = "spaces"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    icon = Column(String(100), nullable=True, default="📁")
    color = Column(String(20), nullable=True, default="#3b82f6")
    is_public = Column(Boolean, default=False)
    status = Column(String(20), nullable=False, default="active")
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    start_date = Column(String(20), nullable=True)
    end_date = Column(String(20), nullable=True)
    tags = Column(JSON, nullable=True)
    banner_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner = relationship("User", foreign_keys=[owner_id])


class Page(Base):
    __tablename__ = "pages"

    id = Column(Integer, primary_key=True, index=True)
    space_id = Column(Integer, ForeignKey("spaces.id", ondelete="CASCADE"), nullable=False)
    parent_id = Column(Integer, ForeignKey("pages.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=True)
    slug = Column(String(500), index=True, nullable=False)
    position = Column(Integer, default=0)
    is_archived = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("space_id", "slug", name="uq_page_slug_per_space"),
    )


class PageVersion(Base):
    __tablename__ = "page_versions"

    id = Column(Integer, primary_key=True, index=True)
    page_id = Column(Integer, ForeignKey("pages.id", ondelete="CASCADE"), nullable=False)
    version = Column(Integer, nullable=False)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=True)
    change_note = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("page_id", "version", name="uq_page_version"),
    )


class PageComment(Base):
    __tablename__ = "page_comments"

    id = Column(Integer, primary_key=True, index=True)
    page_id = Column(Integer, ForeignKey("pages.id", ondelete="CASCADE"), nullable=False)
    parent_id = Column(Integer, ForeignKey("page_comments.id", ondelete="CASCADE"), nullable=True)
    content = Column(Text, nullable=False)
    author_name = Column(String(255), nullable=True, default="Anonymous")
    created_at = Column(DateTime, default=datetime.utcnow)


class ChatConversation(Base):
    __tablename__ = "chat_conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False, default="Nueva conversación")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    messages = relationship(
        "ChatMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatMessage.created_at, ChatMessage.id",
    )

    __table_args__ = (
        Index("ix_chat_conversations_user_updated", "user_id", "updated_at"),
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(
        Integer,
        ForeignKey("chat_conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role = Column(String(20), nullable=False)
    content = Column(Text, nullable=False)
    context_label = Column(String(100), nullable=True)
    supported = Column(Boolean, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversation = relationship("ChatConversation", back_populates="messages")

    __table_args__ = (
        Index("ix_chat_messages_conversation_created", "conversation_id", "created_at"),
    )


class Certification(Base):
    __tablename__ = "certifications"

    id = Column(Integer, primary_key=True, index=True)
    space_id = Column(Integer, ForeignKey("spaces.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(255), nullable=False)
    environment = Column(String(100), default="QA")
    version = Column(String(50), default="1.0")
    terminal_type = Column(String(100), default="ATM/VTS")
    responsible = Column(String(255), default="QA Automatización")
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TestCase(Base):
    __tablename__ = "test_cases"

    id = Column(Integer, primary_key=True, index=True)
    certification_id = Column(Integer, ForeignKey("certifications.id", ondelete="CASCADE"), nullable=False)
    case_number = Column(String(100), nullable=False)
    prefix = Column(String(50), nullable=False)
    sheet_name = Column(String(255), nullable=True)
    status = Column(String(50), default=CaseStatus.PENDING.value, nullable=False)
    case_name = Column(String(255), nullable=True)
    req_xml = Column(Text, nullable=True)
    resp_xml = Column(Text, nullable=True)
    observations = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("certification_id", "prefix", "case_number", name="uq_test_case_unique"),
    )


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    test_case_id = Column(Integer, ForeignKey("test_cases.id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String(1024), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Template(Base):
    __tablename__ = "templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    file_path = Column(String(1024), nullable=False)
    is_default = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class ExcelTemplate(Base):
    __tablename__ = "excel_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    form_type = Column(String(50), default="FOR-2")
    file_path = Column(String(1024), nullable=False)
    token_mapping = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    certification_id = Column(Integer, ForeignKey("certifications.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default=TaskStatus.PENDING.value, nullable=False)
    priority = Column(String(50), default=TaskPriority.MEDIUM.value, nullable=False)
    due_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TimeEntry(Base):
    __tablename__ = "time_entries"

    id = Column(Integer, primary_key=True, index=True)
    certification_id = Column(Integer, ForeignKey("certifications.id", ondelete="CASCADE"), nullable=True)
    gti_certification_id = Column(Integer, ForeignKey("gti_certifications.id", ondelete="SET NULL"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True)
    test_case_id = Column(Integer, ForeignKey("test_cases.id", ondelete="SET NULL"), nullable=True)
    description = Column(String(500), nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)
    is_running = Column(Boolean, default=False)
    user = Column(String(255), default="QA Automatización")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


Space.pages = relationship("Page", back_populates="space", cascade="all, delete-orphan")
Space.certifications = relationship("Certification", back_populates="space", cascade="all, delete-orphan")
Space.gti_certifications = relationship("GtiCertification", back_populates="space", cascade="all, delete-orphan")

Page.space = relationship("Space", back_populates="pages")

Certification.space = relationship("Space", back_populates="certifications")
Certification.test_cases = relationship("TestCase", back_populates="certification", cascade="all, delete-orphan")
Certification.tasks = relationship("Task", back_populates="certification", cascade="all, delete-orphan")
Certification.time_entries = relationship("TimeEntry", back_populates="certification", cascade="all, delete-orphan")

TestCase.certification = relationship("Certification", back_populates="test_cases")
TestCase.evidence = relationship("Evidence", back_populates="test_case", cascade="all, delete-orphan")
TestCase.time_entries = relationship("TimeEntry", back_populates="test_case")

Evidence.test_case = relationship("TestCase", back_populates="evidence")

Task.certification = relationship("Certification", back_populates="tasks")
Task.time_entries = relationship("TimeEntry", back_populates="task")

TimeEntry.certification = relationship("Certification", back_populates="time_entries")
TimeEntry.gti_certification = relationship("GtiCertification", back_populates="time_entries")
TimeEntry.task = relationship("Task", back_populates="time_entries")
TimeEntry.test_case = relationship("TestCase", back_populates="time_entries")

PageVersion.page = relationship("Page", back_populates="versions")
PageComment.page = relationship("Page", backref="comments")
Page.versions = relationship("PageVersion", back_populates="page",
    passive_deletes=True, cascade="save-update, merge")


# ═══ GTI-CPP-PRO Models ═══════════════════════════════════════════════

class GtiCertificationStatus(str, enum.Enum):
    NUEVA_SOLICITUD = "nueva_solicitud"
    AUTORIZADO_PARA_QA = "autorizado_para_qa"
    VALIDANDO_AMBIENTE_QA = "validando_ambiente_qa"
    VALIDANDO_DOCUMENTACION = "validando_documentacion"
    TESTER_QA_ASIGNADO = "tester_qa_asignado"
    PLAN_PRUEBAS_APROBADO = "plan_pruebas_aprobado"
    GUION_PRUEBAS_APROBADO = "guion_pruebas_aprobado"
    EJECUCION_PRUEBAS = "ejecucion_pruebas"
    CON_DEFECTOS = "con_defectos"
    INFORME_REVISION = "informe_revision"
    PENDIENTE_CIERRE = "pendiente_cierre"
    CERTIFICADA = "certificada"
    SUSPENDIDA = "suspendida"


class GtiCertificationType(str, enum.Enum):
    REQUERIMIENTO_INTERNO = "requerimiento_interno"
    REQUERIMIENTO_EXTERNO = "requerimiento_externo"
    MEJORA = "mejora"
    INCIDENCIA = "incidencia"


class GtiTestCaseStatus(str, enum.Enum):
    NUEVO = "nuevo"
    EN_PROCESO = "en_proceso"
    PENDIENTE = "pendiente"
    FALLIDO = "fallido"
    COMPLETO = "completo"
    NO_APLICA = "no_aplica"
    RE_TESTING = "re_testing"
    CERRADO_CON_OBSERVACION = "cerrado_con_observacion"


class GtiDefectStatus(str, enum.Enum):
    NUEVO = "nuevo"
    EN_REVISION = "en_revision"
    PENDIENTE = "pendiente"
    RESUELTO = "resuelto"
    CERRADO = "cerrado"


class GtiCertification(Base):
    __tablename__ = "gti_certifications"

    id = Column(Integer, primary_key=True, index=True)
    space_id = Column(Integer, ForeignKey("spaces.id", ondelete="CASCADE"), nullable=True)
    codigo_requerimiento = Column(String(100), nullable=False)
    nombre = Column(String(255), nullable=False)
    tipo = Column(String(50), default=GtiCertificationType.REQUERIMIENTO_INTERNO.value)
    solicitante = Column(String(255), default="")
    responsable_funcional = Column(String(255), default="")
    administrador_qa = Column(String(255), default="")
    tester_qa = Column(String(255), default="")
    tester_qa_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    tester_qa_ids = Column(JSON, default=list)
    estado = Column(String(50), default=GtiCertificationStatus.NUEVA_SOLICITUD.value)
    prioridad = Column(String(20), default=TaskPriority.MEDIUM.value)
    fecha_solicitud = Column(String(30), default="")
    fecha_plan_inicio = Column(String(30), default="")
    fecha_plan_fin = Column(String(30), default="")
    fecha_real_inicio = Column(String(30), nullable=True)
    fecha_real_fin = Column(String(30), nullable=True)
    descripcion = Column(Text, default="")
    documentacion = Column(JSON, default=list)
    suspensiones = Column(JSON, default=list)
    lecciones_aprendidas = Column(JSON, default=list)
    historial_estado = Column(JSON, default=list)
    etiquetas = Column(JSON, default=list)
    tester_qa_list = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    space = relationship("Space")
    test_cases = relationship("GtiTestCase", back_populates="certification", cascade="all, delete-orphan")
    defects = relationship("GtiDefect", back_populates="certification", cascade="all, delete-orphan")
    time_entries = relationship("TimeEntry", back_populates="gti_certification")


class GtiTestCase(Base):
    __tablename__ = "gti_test_cases"

    id = Column(Integer, primary_key=True, index=True)
    certification_id = Column(Integer, ForeignKey("gti_certifications.id", ondelete="CASCADE"), nullable=False)
    identificador = Column(String(50), nullable=False)
    tipo_prueba = Column(String(100), default="Funcional")
    origen_transaccion = Column(String(255), default="")
    pre_requisitos = Column(Text, default="")
    nombre = Column(String(255), default="")
    descripcion = Column(Text, default="")
    resultado_esperado = Column(Text, default="")
    tipo_lectura = Column(String(100), default="")
    restriccion_resultado = Column(String(255), default="")
    clasificacion = Column(String(50), default="obligatorio")
    evidencias = Column(JSON, default=list)
    evidencia_imagenes = Column(JSON, default=list)
    ip_origen = Column(String(50), default="")
    ip_destino = Column(String(50), default="")
    puerto = Column(String(20), default="")
    estado = Column(String(50), default=GtiTestCaseStatus.NUEVO.value)
    request = Column(Text, default="")
    response = Column(Text, default="")
    observaciones = Column(Text, default="")
    hoja = Column(String(100), default="")
    etiquetas = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    certification = relationship("GtiCertification", back_populates="test_cases")
    defects = relationship("GtiDefect", back_populates="test_case")


class GtiDefect(Base):
    __tablename__ = "gti_defects"

    id = Column(Integer, primary_key=True, index=True)
    certification_id = Column(Integer, ForeignKey("gti_certifications.id", ondelete="CASCADE"), nullable=False)
    test_case_id = Column(Integer, ForeignKey("gti_test_cases.id", ondelete="SET NULL"), nullable=True)
    identificador = Column(String(50), nullable=False)
    descripcion = Column(Text, nullable=False)
    pasos_reproducir = Column(Text, default="")
    fecha_identificacion = Column(String(30), default="")
    estado = Column(String(50), default=GtiDefectStatus.NUEVO.value)
    clasificacion = Column(String(50), default="medio")
    evidencias = Column(JSON, default=list)
    version_producto = Column(String(100), default="")
    responsable_solucion = Column(String(255), default="")
    fecha_solucion = Column(String(30), nullable=True)
    detalle_solucion = Column(Text, default="")
    etiquetas = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    certification = relationship("GtiCertification", back_populates="defects")
    test_case = relationship("GtiTestCase", back_populates="defects")


class SpaceMember(Base):
    __tablename__ = "space_members"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    space_id = Column(Integer, ForeignKey("spaces.id", ondelete="CASCADE"), nullable=False)
    user_name = Column(String(255), nullable=False)
    user_role = Column(String(50), default="tester_qa")
    added_by = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class SpaceActivity(Base):
    __tablename__ = "space_activities"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    space_id = Column(Integer, ForeignKey("spaces.id", ondelete="CASCADE"), nullable=False)
    user_name = Column(String(255), nullable=False)
    action = Column(String(100), nullable=False)
    target_type = Column(String(50), nullable=True)
    target_id = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
