import asyncio
import logging
import uuid

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import resolve_token_user, token_user_is_active
from app.services.realtime import realtime_manager


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/realtime", tags=["realtime"])

AUTHENTICATION_TIMEOUT_SECONDS = 5
SESSION_REVALIDATION_INTERVAL_SECONDS = 30


def _authenticated_user(token: str, db: Session) -> User | None:
    db.expire_all()
    user = resolve_token_user(token, db)
    if user is None or not token_user_is_active(user):
        return None
    return user


def _client_id(value: object) -> str:
    if isinstance(value, str):
        normalized = value.strip()[:128]
        if normalized:
            return normalized
    return uuid.uuid4().hex


@router.websocket("/ws")
async def realtime_websocket(
    websocket: WebSocket,
    db: Session = Depends(get_db),
) -> None:
    await websocket.accept()
    connected = False

    try:
        authentication = await asyncio.wait_for(
            websocket.receive_json(),
            timeout=AUTHENTICATION_TIMEOUT_SECONDS,
        )
        if authentication.get("type") != "authenticate":
            await websocket.close(code=4401, reason="Authentication required")
            return

        token = authentication.get("token")
        user = _authenticated_user(token, db) if isinstance(token, str) else None
        if user is None:
            await websocket.close(code=4401, reason="Invalid or expired token")
            return

        client_id = _client_id(authentication.get("client_id"))
        await realtime_manager.connect(
            websocket,
            client_id=client_id,
            user_id=user.id,
        )
        connected = True

        while True:
            try:
                message = await asyncio.wait_for(
                    websocket.receive_json(),
                    timeout=SESSION_REVALIDATION_INTERVAL_SECONDS,
                )
            except asyncio.TimeoutError:
                message = None

            if _authenticated_user(token, db) is None:
                await websocket.close(code=4401, reason="Session expired or revoked")
                return

            if message is None:
                continue
            if message.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    except (asyncio.TimeoutError, WebSocketDisconnect):
        pass
    except Exception:
        logger.exception("Unexpected realtime WebSocket error")
        try:
            await websocket.close(code=1011, reason="Realtime connection error")
        except RuntimeError:
            pass
    finally:
        if connected:
            await realtime_manager.disconnect(websocket)
