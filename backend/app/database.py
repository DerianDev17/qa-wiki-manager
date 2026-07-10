from sqlalchemy import create_engine, text, inspect
from sqlalchemy.orm import sessionmaker
from contextlib import contextmanager

from app.config import settings
from app.base import Base


engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
    echo=settings.DEBUG
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_db_session():
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def _migrate_add_columns():
    insp = inspect(engine)
    if "gti_certifications" in insp.get_table_names():
        cert_cols = {c["name"] for c in insp.get_columns("gti_certifications")}
        with engine.begin() as conn:
            if "historial_estado" not in cert_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN historial_estado JSON DEFAULT '[]'"))
            if "etiquetas" not in cert_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN etiquetas JSON DEFAULT '[]'"))

    if "gti_test_cases" in insp.get_table_names():
        case_cols = {c["name"] for c in insp.get_columns("gti_test_cases")}
        with engine.begin() as conn:
            if "etiquetas" not in case_cols:
                conn.execute(text("ALTER TABLE gti_test_cases ADD COLUMN etiquetas JSON DEFAULT '[]'"))
            if "request" not in case_cols:
                conn.execute(text("ALTER TABLE gti_test_cases ADD COLUMN request TEXT DEFAULT ''"))
            if "response" not in case_cols:
                conn.execute(text("ALTER TABLE gti_test_cases ADD COLUMN response TEXT DEFAULT ''"))

    if "gti_defects" in insp.get_table_names():
        defect_cols = {c["name"] for c in insp.get_columns("gti_defects")}
        with engine.begin() as conn:
            if "etiquetas" not in defect_cols:
                conn.execute(text("ALTER TABLE gti_defects ADD COLUMN etiquetas JSON DEFAULT '[]'"))
            if "fecha_solucion" not in defect_cols:
                conn.execute(text("ALTER TABLE gti_defects ADD COLUMN fecha_solucion VARCHAR(30)"))
            if "detalle_solucion" not in defect_cols:
                conn.execute(text("ALTER TABLE gti_defects ADD COLUMN detalle_solucion TEXT DEFAULT ''"))


def _migrate_add_user_management_columns():
    insp = inspect(engine)
    tables = insp.get_table_names()

    with engine.begin() as conn:
        if "users" in tables:
            user_cols = {c["name"] for c in insp.get_columns("users")}
            if "role_id" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN role_id INTEGER"))
            if "last_login" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN last_login DATETIME"))
            if "failed_login_attempts" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0"))
            if "locked_until" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN locked_until DATETIME"))

        if "gti_certifications" in tables:
            gti_cols = {c["name"] for c in insp.get_columns("gti_certifications")}
            if "solicitante_id" not in gti_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN solicitante_id INTEGER"))
            if "responsable_funcional_id" not in gti_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN responsable_funcional_id INTEGER"))
            if "administrador_qa_id" not in gti_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN administrador_qa_id INTEGER"))
            if "tester_qa_id" not in gti_cols:
                conn.execute(text("ALTER TABLE gti_certifications ADD COLUMN tester_qa_id INTEGER"))


def init_db():
    from app.models import Space, Page, PageVersion, PageComment
    from app.models import Certification, TestCase, Evidence, Template, Task
    from app.models import GtiCertification, GtiTestCase, GtiDefect
    from app.models import User, UserAuditLog, UserGroup, UserGroupMember, Notification, Role
    Base.metadata.create_all(bind=engine)
    _migrate_add_columns()
    _migrate_add_user_management_columns()