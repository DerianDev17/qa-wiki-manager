import logging
import time
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings
from app.database import get_db
from app.models import TestCase, Evidence, Certification, Task, Page, PageVersion, PageComment, Space

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/cleanup", tags=["cleanup"])

# Rate limiting: max 1 cleanup per 5 minutes
_last_cleanup_time = 0
CLEANUP_COOLDOWN = 300  # 5 minutes


def _get_cleanup_token() -> str:
    """Get cleanup token from env var or generate a secure default."""
    token = getattr(settings, "CLEANUP_TOKEN", None) or settings.SECRET_KEY
    return token


def _verify_cleanup_token(token: str) -> bool:
    """Verify the cleanup token matches the configured one."""
    expected = _get_cleanup_token()
    if not expected or not token:
        return False
    return token == expected


@router.delete("/test-data")
def cleanup_test_data(
    x_cleanup_token: str = Header(..., alias="X-Cleanup-Token", description="Secret token for cleanup authorization"),
    db: Session = Depends(get_db)
):
    global _last_cleanup_time

    # Verify token
    if not _verify_cleanup_token(x_cleanup_token):
        logger.warning("Unauthorized cleanup attempt")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid cleanup token. Set CLEANUP_TOKEN env var or use SECRET_KEY."
        )

    # Rate limiting
    now = time.time()
    elapsed = now - _last_cleanup_time
    if elapsed < CLEANUP_COOLDOWN and _last_cleanup_time > 0:
        remaining = int(CLEANUP_COOLDOWN - elapsed)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Cleanup cooldown active. Try again in {remaining} seconds."
        )

    _last_cleanup_time = now
    deleted = {}

    count = db.query(Evidence).count()
    db.query(Evidence).delete()
    deleted["evidence"] = count

    count = db.query(TestCase).count()
    db.query(TestCase).delete()
    deleted["test_cases"] = count

    count = db.query(Task).count()
    db.query(Task).delete()
    deleted["tasks"] = count

    count = db.query(Certification).count()
    db.query(Certification).delete()
    deleted["certifications"] = count

    db.commit()

    logger.warning(f"Cleanup executed: {sum(deleted.values())} records deleted")
    return {
        "deleted": deleted,
        "message": f"Datos de prueba eliminados: {sum(deleted.values())} registros en total"
    }
