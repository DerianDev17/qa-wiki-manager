import logging
import uuid
import sys
import traceback
from contextlib import asynccontextmanager
from sqlalchemy import text
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from datetime import datetime

from app.config import settings
from app.database import SessionLocal, get_db, engine, Base, init_db
from app.services.pdf_service import is_libreoffice_available


from app.routers import spaces, pages, certifications, test_cases, documents, dashboard, evidence, tasks, cleanup, templates, time_entries, gti, realtime, chat
from app.routers.auth import (
    resolve_token_user,
    router as auth_router,
    token_user_is_active,
)
from app.routers.users import router as users_router
from app.routers.documents import router as documents_router
from app.services.realtime import (
    realtime_action,
    realtime_manager,
    realtime_resource,
    should_broadcast_change,
)


logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

startup_errors = []

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; "
        "script-src 'self' https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
        "img-src 'self' data: https://fastapi.tiangolo.com; "
        "font-src 'self' data:; "
        "object-src 'none'; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self'"
    ),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"DEBUG: {settings.DEBUG}")
    logger.info(f"CORS origins: {settings.CORS_ORIGINS}")

    try:
        init_db()
        logger.info("Database initialized successfully")

        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            logger.info("Database connection test: OK")
    except Exception as e:
        error_id = str(uuid.uuid4())[:8]
        logger.error(f"Database init failed [{error_id}]: {type(e).__name__}: {e}")
        startup_errors.append({
            "id": error_id,
            "time": datetime.utcnow().isoformat(),
            "type": type(e).__name__,
            "message": str(e)
        })

    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="QA Wiki Manager - Sistema de gestiÃ³n de documentaciÃ³n y certificaciones QA",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "X-Requested-With", "X-API-Key", "X-Cleanup-Token", "X-Realtime-Client-ID"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOADS_DIR)), name="uploads")


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    for header, value in SECURITY_HEADERS.items():
        response.headers.setdefault(header, value)
    return response


@app.middleware("http")
async def publish_realtime_changes(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    if should_broadcast_change(request.method, path, response.status_code):
        origin_client_id = request.headers.get("x-realtime-client-id")
        if origin_client_id:
            origin_client_id = origin_client_id.strip()[:128] or None
        realtime_manager.publish_change(
            resource=realtime_resource(path),
            action=realtime_action(request.method),
            path=path,
            origin_client_id=origin_client_id,
        )
    return response


PUBLIC_MUTATION_PATHS = {
    "/api/auth/login",
    "/api/cleanup/test-data",
}


@app.middleware("http")
async def require_authenticated_mutations(request: Request, call_next):
    if (
        settings.DEBUG
        or request.method.upper() not in {"POST", "PUT", "PATCH", "DELETE"}
        or not request.url.path.startswith("/api/")
        or request.url.path in PUBLIC_MUTATION_PATHS
    ):
        return await call_next(request)

    authorization = request.headers.get("authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return JSONResponse(
            status_code=401,
            content={"detail": "Token required"},
            headers={"WWW-Authenticate": "Bearer"},
        )

    with SessionLocal() as db:
        user = resolve_token_user(token, db)
        if user is None:
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid or expired token"},
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not token_user_is_active(user):
            return JSONResponse(
                status_code=403,
                content={"detail": "User account is inactive or locked"},
            )

    return await call_next(request)




@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTP {exc.status_code}: {exc.detail} - {request.url}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    error_id = str(uuid.uuid4())[:8]
    exc_trace = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    
    logger.error(
        f"Unhandled exception [ID: {error_id}]: {type(exc).__name__}: {exc}\n{exc_trace}"
    )
    
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "error_id": error_id,
        }
    )


app.include_router(spaces.router)
app.include_router(pages.router)
app.include_router(certifications.router)
app.include_router(test_cases.router)
app.include_router(documents_router)
app.include_router(dashboard.router)
app.include_router(evidence.router)
app.include_router(tasks.router)
app.include_router(cleanup.router)
app.include_router(templates.router)
app.include_router(time_entries.router)
app.include_router(gti.router)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(realtime.router)
app.include_router(chat.router)



@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "status": "running",
        "debug": settings.DEBUG
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "libreoffice_available": is_libreoffice_available(),
        "version": settings.APP_VERSION
    }


@app.get("/debug")
async def debug_info():
    if not settings.DEBUG:
        raise HTTPException(status_code=404, detail="Not found")
    
    db_status = "unknown"
    db_tables = []
    
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            db_status = "connected"
        
        from sqlalchemy import inspect
        inspector = inspect(engine)
        db_tables = inspector.get_table_names()
    except Exception as e:
        db_status = f"error: {type(e).__name__}"

    return {
        "timestamp": datetime.utcnow().isoformat(),
        "startup_errors_count": len(startup_errors),
        "database": {
            "status": db_status,
            "tables_count": len(db_tables)
        },
        "settings": {
            "debug": settings.DEBUG,
            "app_version": settings.APP_VERSION
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
