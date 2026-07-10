from fastapi import APIRouter, Depends

from .generate import router as generate_router
from .convert import router as convert_router
from .download import router as download_router
from .exports import router as exports_router

router = APIRouter(prefix="/api/documents", tags=["documents"])

router.include_router(generate_router)
router.include_router(convert_router)
router.include_router(download_router)
router.include_router(exports_router)
