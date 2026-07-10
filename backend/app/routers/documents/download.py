import logging
import json
import zipfile
import tempfile
from pathlib import Path
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from .utils import _is_path_allowed

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/download-zip")
def download_zip(paths: str = Query(..., description="JSON list of file paths")):
    try:
        file_list = json.loads(paths)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid paths JSON")

    validated = []
    for p in file_list:
        fp = Path(p)
        if _is_path_allowed(fp) and fp.exists():
            validated.append(fp)

    if not validated:
        raise HTTPException(status_code=404, detail="No valid files to zip")

    zip_buffer = tempfile.NamedTemporaryFile(delete=False, suffix=".zip")
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for fp in validated:
            zf.write(fp, arcname=fp.name)

    zip_buffer.close()

    return FileResponse(
        path=zip_buffer.name,
        media_type="application/zip",
        filename="documentos_convertidos.zip",
        headers={"Content-Disposition": "attachment; filename=documentos_convertidos.zip"},
    )


@router.get("/download/{file_path:path}")
def download_file(file_path: str):
    from fastapi import status

    file = Path(file_path)

    if not _is_path_allowed(file):
        logger.warning(f"Unauthorized download attempt: {file_path}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    try:
        resolved = file.resolve()
        if not resolved.exists():
            raise HTTPException(status_code=404, detail="File not found")

        if not resolved.is_file():
            raise HTTPException(status_code=400, detail="Not a file")

        return FileResponse(
            path=str(resolved),
            media_type="application/octet-stream",
            filename=resolved.name
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Download error: {e}")
        raise HTTPException(status_code=500, detail="Download error")
