import logging
import os
from typing import Optional
from pathlib import Path

from app.config import settings
from app.services.docx_generator import sanitize_filename

logger = logging.getLogger(__name__)

ALLOWED_DOWNLOAD_DIRS = [
    settings.OUTPUT_DIR.resolve(),
    settings.ASSETS_DIR.resolve(),
    settings.UPLOADS_DIR.resolve(),
]


def _is_path_allowed(file_path: Path) -> bool:
    try:
        resolved = file_path.resolve()
        for allowed_dir in ALLOWED_DOWNLOAD_DIRS:
            try:
                resolved.relative_to(allowed_dir)
                return True
            except ValueError:
                continue
        return False
    except Exception:
        return False


def get_default_template_path() -> Optional[Path]:
    template_path = settings.ASSETS_DIR / "plantilla.docx"
    if template_path.exists():
        return template_path
    return None


def validate_template_upload(filename: str, content: bytes) -> str:
    if not filename or not filename.lower().endswith(".docx"):
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .docx files are allowed"
        )

    safe_filename = sanitize_filename(filename)
    if ".." in safe_filename or os.path.sep in safe_filename:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename"
        )

    max_size = 50 * 1024 * 1024
    if len(content) > max_size:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Max size: {max_size // 1024 // 1024}MB"
        )

    if len(content) < 100:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too small to be a valid DOCX"
        )

    return safe_filename
