import asyncio

import pytest
from starlette.websockets import WebSocketDisconnect

from app.models.user import User
from app.routers.auth import (
    _token_blacklist,
    create_access_token,
    decode_token,
    hash_password,
)
from app.services.realtime import RealtimeConnectionManager, should_broadcast_change


def _create_user(test_db, username: str = "realtime_user") -> User:
    user = User(
        username=username,
        email=f"{username}@example.com",
        password_hash=hash_password("Realtime123"),
        nombre="Realtime User",
        rol="tester_qa",
        activo=True,
        super_admin=False,
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


def _authenticate(websocket, token: str, client_id: str = "browser-a") -> dict:
    websocket.send_json(
        {
            "type": "authenticate",
            "token": token,
            "client_id": client_id,
        }
    )
    return websocket.receive_json()


def _receive_change(websocket) -> dict:
    for _ in range(3):
        message = websocket.receive_json()
        if message.get("type") == "data.changed":
            return message
    raise AssertionError("No realtime change event was received")


def test_realtime_rejects_invalid_tokens(client):
    with client.websocket_connect("/api/realtime/ws") as websocket:
        websocket.send_json(
            {
                "type": "authenticate",
                "token": "invalid-token",
                "client_id": "browser-a",
            }
        )

        with pytest.raises(WebSocketDisconnect) as disconnected:
            websocket.receive_json()

    assert disconnected.value.code == 4401


def test_realtime_broadcasts_successful_mutations_to_other_clients(
    client, test_db
):
    user = _create_user(test_db)
    token = create_access_token(
        {"sub": user.id, "username": user.username, "rol": user.rol}
    )
    assert decode_token(token)["sub"] == str(user.id)

    with client.websocket_connect("/api/realtime/ws") as websocket:
        ready = _authenticate(websocket, token, client_id="browser-b")
        assert ready["type"] == "realtime.ready"
        assert ready["client_id"] == "browser-b"

        response = client.post(
            "/api/time-entries/manual",
            headers={"X-Realtime-Client-ID": "browser-a"},
            json={
                "description": "Validacion multiusuario",
                "start_time": "2026-07-21T09:00:00",
                "end_time": "2026-07-21T09:30:00",
                "user": user.email,
            },
        )

        assert response.status_code == 201
        event = _receive_change(websocket)
        assert event["resource"] == "time-entries"
        assert event["action"] == "create"
        assert event["path"] == "/api/time-entries/manual"
        assert event["origin_client_id"] == "browser-a"
        assert event["sequence"] >= 1


def test_realtime_disconnects_blacklisted_sessions(client, test_db):
    user = _create_user(test_db, username="revoked_realtime_user")
    token = create_access_token(
        {"sub": user.id, "username": user.username, "rol": user.rol}
    )

    try:
        with client.websocket_connect("/api/realtime/ws") as websocket:
            assert _authenticate(websocket, token)["type"] == "realtime.ready"
            _token_blacklist.add(token)
            websocket.send_json({"type": "ping"})

            disconnected = None
            for _ in range(3):
                try:
                    websocket.receive_json()
                except WebSocketDisconnect as error:
                    disconnected = error
                    break

        assert disconnected is not None
        assert disconnected.code == 4401
    finally:
        _token_blacklist.discard(token)


def test_private_chat_mutations_do_not_trigger_global_refreshes():
    assert not should_broadcast_change(
        "POST",
        "/api/chat/conversations/1/messages",
        201,
    )


@pytest.mark.asyncio
async def test_realtime_broadcast_drops_slow_clients_without_blocking(monkeypatch):
    class FastSocket:
        def __init__(self):
            self.messages = []

        async def send_json(self, message):
            self.messages.append(message)

    class SlowSocket:
        async def send_json(self, message):
            await asyncio.sleep(1)

    monkeypatch.setattr("app.services.realtime.SEND_TIMEOUT_SECONDS", 0.01)
    manager = RealtimeConnectionManager()
    fast = FastSocket()
    slow = SlowSocket()
    manager._connections[fast] = {"client_id": "fast", "user_id": 1}
    manager._connections[slow] = {"client_id": "slow", "user_id": 2}

    await asyncio.wait_for(
        manager.broadcast_change(
            resource="pages",
            action="update",
            path="/api/pages/1",
            origin_client_id=None,
        ),
        timeout=0.1,
    )

    assert fast.messages[-1]["type"] == "data.changed"
    assert slow not in manager._connections
