from datetime import datetime, timedelta
from typing import Optional
import logging
import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import JWTError, jwt

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.services.audit import log_user_login, log_user_logout, log_user_created, log_password_changed

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])
security = HTTPBearer(auto_error=False)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 8

MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_DURATION_MINUTES = 15

_token_blacklist = set()

# ─── Rate limiter (in-memory) ────────────────────────────────────────
RATE_LIMIT_WINDOW = 60  # seconds
RATE_LIMIT_MAX = 10     # requests per window per IP

_rate_store: dict[str, list[float]] = defaultdict(list)


def _check_rate_limit(ip: str) -> None:
    now = time.time()
    window_start = now - RATE_LIMIT_WINDOW
    _rate_store[ip] = [t for t in _rate_store[ip] if t > window_start]
    if len(_rate_store[ip]) >= RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiadas solicitudes. Intente nuevamente en 60 segundos.",
        )
    _rate_store[ip].append(now)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> Optional[dict]:
    if token in _token_blacklist:
        return None
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def _get_dev_user(db: Session) -> Optional[User]:
    if not settings.DEBUG:
        logger.debug("_get_dev_user: DEBUG is False, skipping bypass")
        return None
    user = db.query(User).order_by(User.super_admin.desc(), User.id).first()
    if not user:
        logger.info("_get_dev_user: No users found, creating dev_admin user")
        user = User(
            username="dev_admin",
            email="dev@localhost",
            password_hash=hash_password("devadmin"),
            nombre="Dev Admin",
            rol="administrador_qa",
            activo=True,
            super_admin=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        logger.debug(f"_get_dev_user: Returning existing user id={user.id} username={user.username}")
    return user


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    if not credentials:
        dev_user = _get_dev_user(db)
        if dev_user:
            return dev_user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    payload = decode_token(token)
    if not payload:
        dev_user = _get_dev_user(db)
        if dev_user:
            return dev_user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    if not user_id:
        dev_user = _get_dev_user(db)
        if dev_user:
            return dev_user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        dev_user = _get_dev_user(db)
        if dev_user:
            return dev_user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.activo and not current_user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )

    if current_user.locked_until and current_user.locked_until > datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is temporarily locked due to multiple failed login attempts",
        )

    return current_user


async def require_super_admin(current_user: User = Depends(get_current_active_user)) -> User:
    if not current_user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required",
        )
    return current_user


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str
    nombre: str
    rol: Optional[str] = "tester_qa"


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    nombre: str
    rol: str
    activo: bool
    super_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True


def get_user_permissions(user: User) -> list[str]:
    if user.super_admin:
        return ["*:*"]

    if user.role and user.role.permissions:
        return user.role.permissions

    from app.models.user_management import DEFAULT_ROLES
    role_config = DEFAULT_ROLES.get(user.rol, {})
    return role_config.get("permissions", [])


@router.post("/login")
async def login(request: LoginRequest, req: Request, db: Session = Depends(get_db)):
    import traceback as _tb
    try:
        client_ip = req.client.host if req.client else "unknown"
        _check_rate_limit(client_ip)
        user = db.query(User).filter(User.username == request.username).first()

        if user and user.locked_until and user.locked_until > datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is temporarily locked due to multiple failed login attempts. Try again later.",
            )

        if not user or not verify_password(request.password, user.password_hash):
            if user:
                user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
                if user.failed_login_attempts >= MAX_LOGIN_ATTEMPTS:
                    user.locked_until = datetime.utcnow() + timedelta(minutes=LOCKOUT_DURATION_MINUTES)
                    user.failed_login_attempts = 0
                db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
            )

        if not user.activo and not user.super_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive",
            )

        access_token = create_access_token(data={"sub": user.id, "username": user.username, "rol": user.rol})

        log_user_login(db, user, req.client.host if req.client else None)

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "nombre": user.nombre,
                "rol": user.rol,
                "super_admin": user.super_admin,
                "permissions": get_user_permissions(user),
            }
        }
    except HTTPException:
        raise
    except Exception as _e:
        _tb_str = "".join(_tb.format_exception(type(_e), _e, _e.__traceback__))
        logger.critical(f"LOGIN CRASH:\n{_tb_str}")
        return JSONResponse(status_code=500, content={"error": type(_e).__name__, "detail": str(_e), "trace": _tb_str})


@router.post("/register", response_model=UserResponse)
async def register(request: RegisterRequest, req: Request, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.username == request.username).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists",
        )

    existing_email = db.query(User).filter(User.email == request.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    from app.models.user import VALID_ROLES
    if request.rol not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {VALID_ROLES}",
        )

    user = User(
        username=request.username,
        email=request.email,
        password_hash=hash_password(request.password),
        nombre=request.nombre,
        rol=request.rol,
        activo=True,
        super_admin=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return UserResponse.model_validate(user)


@router.post("/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security), req: Request = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if credentials:
        _token_blacklist.add(credentials.credentials)

    log_user_logout(db, current_user, req.client.host if req.client and req.client.host else None)

    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_active_user)):
    return UserResponse.model_validate(current_user)


@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    if not verify_password(request.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    if len(request.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters",
        )

    current_user.password_hash = hash_password(request.new_password)
    current_user.updated_at = datetime.utcnow()
    db.commit()

    log_password_changed(db, current_user, current_user)

    return {"message": "Password changed successfully"}


@router.post("/approve/{user_id}", response_model=UserResponse)
async def approve_user(
    user_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate a super admin",
        )

    user.activo = True
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)

    return UserResponse.model_validate(user)


@router.post("/deactivate/{user_id}", response_model=UserResponse)
async def deactivate_user(
    user_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.super_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate a super admin",
        )

    user.activo = False
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)

    return UserResponse.model_validate(user)