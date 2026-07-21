import asyncio
import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import WebSocket


logger = logging.getLogger(__name__)
SEND_TIMEOUT_SECONDS = 2.0


class RealtimeConnectionManager:
    """Tracks authenticated WebSocket clients for one application process."""

    def __init__(self) -> None:
        self._connections: dict[WebSocket, dict[str, Any]] = {}
        self._sequence = 0
        self._background_tasks: set[asyncio.Task] = set()

    @property
    def connected_clients(self) -> int:
        return len(self._connections)

    @property
    def online_users(self) -> int:
        return len({connection["user_id"] for connection in self._connections.values()})

    async def connect(
        self,
        websocket: WebSocket,
        *,
        client_id: str,
        user_id: int,
    ) -> None:
        self._connections[websocket] = {
            "client_id": client_id,
            "user_id": user_id,
        }
        await websocket.send_json(
            {
                "type": "realtime.ready",
                "client_id": client_id,
                "connected_clients": self.connected_clients,
                "online_users": self.online_users,
            }
        )
        await self.broadcast_presence()

    async def disconnect(self, websocket: WebSocket) -> None:
        removed = self._connections.pop(websocket, None)
        if removed is not None:
            await self.broadcast_presence()

    async def broadcast_presence(self) -> None:
        await self._broadcast(
            {
                "type": "presence.changed",
                "connected_clients": self.connected_clients,
                "online_users": self.online_users,
                "occurred_at": _utc_now(),
            }
        )

    async def broadcast_change(
        self,
        *,
        resource: str,
        action: str,
        path: str,
        origin_client_id: str | None,
    ) -> None:
        self._sequence += 1
        await self._broadcast(
            {
                "type": "data.changed",
                "resource": resource,
                "action": action,
                "path": path,
                "origin_client_id": origin_client_id,
                "occurred_at": _utc_now(),
                "sequence": self._sequence,
            },
            exclude_client_id=origin_client_id,
        )

    def publish_change(
        self,
        *,
        resource: str,
        action: str,
        path: str,
        origin_client_id: str | None,
    ) -> None:
        task = asyncio.create_task(
            self.broadcast_change(
                resource=resource,
                action=action,
                path=path,
                origin_client_id=origin_client_id,
            )
        )
        self._background_tasks.add(task)
        task.add_done_callback(self._background_tasks.discard)
        task.add_done_callback(_log_background_failure)

    async def _broadcast(
        self,
        message: dict[str, Any],
        *,
        exclude_client_id: str | None = None,
    ) -> None:
        targets: list[WebSocket] = []
        for websocket, connection in list(self._connections.items()):
            if exclude_client_id and connection["client_id"] == exclude_client_id:
                continue
            targets.append(websocket)

        results = await asyncio.gather(
            *(
                asyncio.wait_for(
                    websocket.send_json(message),
                    timeout=SEND_TIMEOUT_SECONDS,
                )
                for websocket in targets
            ),
            return_exceptions=True,
        )

        for websocket, result in zip(targets, results):
            if isinstance(result, BaseException):
                logger.debug(
                    "Dropping unavailable realtime client: %s",
                    type(result).__name__,
                )
                self._connections.pop(websocket, None)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _log_background_failure(task: asyncio.Task) -> None:
    if task.cancelled():
        return
    error = task.exception()
    if error is not None:
        logger.error("Realtime background broadcast failed: %s", error)


def realtime_resource(path: str) -> str:
    relative_path = path.removeprefix("/api/")
    return relative_path.split("/", 1)[0] or "application"


def realtime_action(method: str) -> str:
    return {
        "POST": "create",
        "PUT": "update",
        "PATCH": "update",
        "DELETE": "delete",
    }.get(method.upper(), "update")


def should_broadcast_change(method: str, path: str, status_code: int) -> bool:
    if method.upper() not in {"POST", "PUT", "PATCH", "DELETE"}:
        return False
    if status_code >= 400 or not path.startswith("/api/"):
        return False
    return not path.startswith("/api/chat/") and path not in {
        "/api/auth/login",
        "/api/auth/logout",
        "/api/auth/change-password",
    } and not path.startswith("/api/realtime/")


realtime_manager = RealtimeConnectionManager()
