from app.main import app
from app.models import User
from app.routers.auth import get_current_active_user


def _create_user(test_db, suffix: str) -> User:
    user = User(
        username=f"chat_{suffix}",
        email=f"chat_{suffix}@example.com",
        password_hash="not-used-in-tests",
        nombre=f"Usuario {suffix}",
        rol="tester_qa",
        activo=True,
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


def _authenticate_as(user: User) -> None:
    app.dependency_overrides[get_current_active_user] = lambda: user


def test_chat_conversation_persists_messages_and_updates_title(client, test_db):
    user = _create_user(test_db, "owner")
    _authenticate_as(user)

    created = client.post("/api/chat/conversations", json={})
    assert created.status_code == 201
    conversation_id = created.json()["id"]
    assert created.json()["title"] == "Nueva conversación"
    assert created.json()["messages"] == []

    user_message = client.post(
        f"/api/chat/conversations/{conversation_id}/messages",
        json={"role": "user", "content": "¿Cómo va la ejecución de pruebas?"},
    )
    assistant_message = client.post(
        f"/api/chat/conversations/{conversation_id}/messages",
        json={
            "role": "assistant",
            "content": "La ejecución registrada es de 68%.",
            "context_label": "Datos operativos",
            "supported": True,
        },
    )

    assert user_message.status_code == 201
    assert assistant_message.status_code == 201

    detail = client.get(f"/api/chat/conversations/{conversation_id}")
    assert detail.status_code == 200
    assert detail.json()["title"] == "¿Cómo va la ejecución de pruebas?"
    assert [message["role"] for message in detail.json()["messages"]] == [
        "user",
        "assistant",
    ]
    assert detail.json()["messages"][1]["context_label"] == "Datos operativos"

    conversations = client.get("/api/chat/conversations")
    assert conversations.status_code == 200
    assert [item["id"] for item in conversations.json()] == [conversation_id]

    deleted = client.delete(f"/api/chat/conversations/{conversation_id}")
    assert deleted.status_code == 204
    assert client.get("/api/chat/conversations").json() == []


def test_chat_conversations_are_isolated_by_user(client, test_db):
    owner = _create_user(test_db, "first")
    another_user = _create_user(test_db, "second")

    _authenticate_as(owner)
    created = client.post(
        "/api/chat/conversations",
        json={"title": "Conversación privada"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["id"]

    _authenticate_as(another_user)
    assert client.get("/api/chat/conversations").json() == []
    assert client.get(f"/api/chat/conversations/{conversation_id}").status_code == 404
    assert client.post(
        f"/api/chat/conversations/{conversation_id}/messages",
        json={"role": "user", "content": "Intento de acceso"},
    ).status_code == 404
    assert client.delete(f"/api/chat/conversations/{conversation_id}").status_code == 404


def test_chat_rejects_empty_messages_and_unknown_roles(client, test_db):
    user = _create_user(test_db, "validation")
    _authenticate_as(user)
    conversation_id = client.post("/api/chat/conversations", json={}).json()["id"]

    empty = client.post(
        f"/api/chat/conversations/{conversation_id}/messages",
        json={"role": "user", "content": "   "},
    )
    invalid_role = client.post(
        f"/api/chat/conversations/{conversation_id}/messages",
        json={"role": "system", "content": "No permitido"},
    )

    assert empty.status_code == 422
    assert invalid_role.status_code == 422
