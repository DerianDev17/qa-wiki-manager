import uuid
import logging
import json
import os
import sys
from pathlib import Path
from pydantic import Field, field_validator, PrivateAttr
from pydantic_settings import BaseSettings, SettingsConfigDict, NoDecode
from typing import Optional, List, Annotated

logger = logging.getLogger(__name__)

DEFAULT_CORS_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]
BACKEND_DIR = Path(__file__).resolve().parent.parent


def _default_output_dir() -> Path:
    """Return a persistent document directory outside the source tree."""
    if os.name == "nt":
        app_data = os.environ.get("LOCALAPPDATA") or os.environ.get("APPDATA")
        if app_data:
            return Path(app_data) / "QA Wiki Manager" / "documents"
        program_data = os.environ.get("PROGRAMDATA", r"C:\ProgramData")
        return Path(program_data) / "QA Wiki Manager" / "documents"

    xdg_data_home = os.environ.get("XDG_DATA_HOME")
    if xdg_data_home:
        return Path(xdg_data_home) / "QA Wiki Manager" / "documents"

    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / "QA Wiki Manager" / "documents"

    return Path.home() / ".local" / "share" / "QA Wiki Manager" / "documents"


def _validate_secret_key() -> None:
    """Validate SECRET_KEY after Settings is fully initialized."""
    if settings._ephemeral_secret_key and not settings.DEBUG:
        logger.critical(
            "SECRET_KEY is not set and DEBUG=False. "
            "For production, set SECRET_KEY to a secure random string "
            "(e.g., 64 hex characters). The application will continue "
            "with an ephemeral key but sessions will be invalidated on restart."
        )


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        case_sensitive=True,
    )

    APP_NAME: str = "QA Wiki Manager"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    UPLOADS_DIR: Path = BASE_DIR / "uploads"
    ASSETS_DIR: Path = BASE_DIR / "assets"
    OUTPUT_DIR: Path = Field(default_factory=_default_output_dir)

    DATABASE_URL: str = f"sqlite:///{DATA_DIR}/qa_wiki.db"

    SECRET_KEY: Optional[str] = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    CLEANUP_TOKEN: Optional[str] = None

    CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(
        default_factory=lambda: DEFAULT_CORS_ORIGINS.copy()
    )
    CORS_ALLOW_CREDENTIALS: bool = True

    LIBREOFFICE_PATH: Optional[str] = None

    MAX_UPLOAD_SIZE_MB: int = 50

    _ephemeral_secret_key: bool = PrivateAttr(default=False)

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value):
        if value in (None, ""):
            return DEFAULT_CORS_ORIGINS.copy()

        if isinstance(value, str):
            text = value.strip()
            if text.startswith("["):
                parsed = json.loads(text)
                if isinstance(parsed, list):
                    return parsed
            return [origin.strip() for origin in text.split(",") if origin.strip()]

        return value

    def model_post_init(self, __context) -> None:
        if self.SECRET_KEY:
            return

        self.SECRET_KEY = uuid.uuid4().hex
        self._ephemeral_secret_key = True
        logger.warning(
            "SECRET_KEY not set in environment. Using an ephemeral key. "
            "Set SECRET_KEY for production to ensure stable sessions."
        )


settings = Settings()
_validate_secret_key()


def _ensure_dirs() -> None:
    settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
    settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    settings.ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    settings.OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


_ensure_dirs()
