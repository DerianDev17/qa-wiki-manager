"""
Authentication module for QA Wiki Manager API.

Provides API key-based authentication with configurable read/write access levels.
"""
import logging
import os
from functools import wraps
from typing import Optional

from fastapi import HTTPException, Header, Request, status, Depends
from fastapi.responses import JSONResponse

from app.config import settings

logger = logging.getLogger(__name__)

# ─── API Key Store ──────────────────────────────────────────────────
# In production, replace this with a database or Redis.
# Keys are stored as plain strings for simplicity.

_API_KEYS: dict[str, dict] = {}


def register_api_key(key: str, name: str = "default", read_only: bool = False) -> None:
    """Register an API key with optional read-only restriction."""
    _API_KEYS[key] = {"name": name, "read_only": read_only}
    logger.info(f"Registered API key: {name} (read_only={read_only})")


def get_api_key_info(key: str) -> Optional[dict]:
    """Get info about an API key, or None if invalid."""
    return _API_KEYS.get(key)


# ─── FastAPI Dependencies ──────────────────────────────────────────

async def require_api_key(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
) -> dict:
    """
    FastAPI dependency that requires a valid API key.
    Only accepts key via X-API-Key header.
    Query string parameter is not accepted for security reasons
    (URLs logged in server logs, browser history, referrer headers).
    """
    key = x_api_key
    if not key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key required. Pass via X-API-Key header.",
            headers={"WWW-Authenticate": "ApiKey"},
        )

    key_info = get_api_key_info(key)
    if not key_info:
        logger.warning(f"Invalid API key attempt: {key[:8]}...")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid API key.",
        )

    return key_info


async def require_write_api_key(
    key_info: dict = Depends(require_api_key),
) -> dict:
    """
    FastAPI dependency that requires a valid API key with write access.
    Read-only keys will be rejected.
    """
    if key_info.get("read_only"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Read-only API key. Write access required.",
        )
    return key_info


# ─── Middleware ─────────────────────────────────────────────────────

async def auth_middleware(request: Request, call_next):
    """
    Optional middleware that enforces API key auth on all endpoints
    except explicitly allowed public paths.
    """
    public_paths = [
        "/health",
        "/docs",
        "/openapi.json",
        "/redoc",
    ]

    path = request.url.path

    # Skip auth for public paths
    if any(path.startswith(p) for p in public_paths):
        return await call_next(request)

    # Skip auth if no API keys are registered (dev mode)
    if not _API_KEYS:
        return await call_next(request)

    # Check for API key (header only - query param is insecure)
    key = request.headers.get("x-api-key")
    if not key:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={
                "detail": "API key required. Pass via X-API-Key header."
            },
            headers={"WWW-Authenticate": "ApiKey"},
        )

    key_info = get_api_key_info(key)
    if not key_info:
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "Invalid API key."},
        )

    # Store key info in request state for downstream use
    request.state.api_key = key_info
    return await call_next(request)


# ─── Initialization ─────────────────────────────────────────────────

def init_auth() -> None:
    """
    Initialize authentication by registering API keys from environment.
    Call this during app startup.
    """
    # Register default key from env var
    default_key = os.getenv("API_KEY")
    if default_key:
        register_api_key(default_key, name="default", read_only=False)
        logger.info("Default API key registered from environment")

    # Register read-only key from env var
    read_only_key = os.getenv("API_KEY_READ_ONLY")
    if read_only_key:
        register_api_key(read_only_key, name="read-only", read_only=True)
        logger.info("Read-only API key registered from environment")

    # Register multiple keys from comma-separated env var
    extra_keys = os.getenv("API_KEYS_EXTRA", "")
    if extra_keys:
        for key_entry in extra_keys.split(","):
            key_entry = key_entry.strip()
            if not key_entry:
                continue
            # Format: key or key:name or key:name:readonly
            parts = key_entry.split(":")
            key = parts[0]
            name = parts[1] if len(parts) > 1 else f"key-{key[:6]}"
            read_only = len(parts) > 2 and parts[2].lower() == "readonly"
            register_api_key(key, name=name, read_only=read_only)

    if not _API_KEYS:
        logger.warning(
            "No API keys registered. All endpoints will be public. "
            "Set API_KEY env var to enable authentication."
        )
