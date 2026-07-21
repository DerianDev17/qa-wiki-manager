from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException
from starlette.requests import Request
from starlette.responses import JSONResponse

from app import auth


@pytest.fixture(autouse=True)
def isolated_api_key_store():
    original = dict(auth._API_KEYS)
    auth._API_KEYS.clear()
    yield
    auth._API_KEYS.clear()
    auth._API_KEYS.update(original)


def _request(path: str = "/api/spaces", api_key: str | None = None) -> Request:
    headers = []
    if api_key is not None:
        headers.append((b"x-api-key", api_key.encode()))
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": path,
            "raw_path": path.encode(),
            "query_string": b"",
            "headers": headers,
            "scheme": "http",
            "server": ("testserver", 80),
            "client": ("testclient", 50000),
            "root_path": "",
            "http_version": "1.1",
        }
    )


def test_register_and_lookup_api_key():
    auth.register_api_key("writer-key", name="automation", read_only=False)

    assert auth.get_api_key_info("writer-key") == {
        "name": "automation",
        "read_only": False,
    }
    assert auth.get_api_key_info("unknown") is None


@pytest.mark.asyncio
async def test_require_api_key_rejects_missing_and_invalid_credentials():
    with pytest.raises(HTTPException) as missing:
        await auth.require_api_key(None)
    assert missing.value.status_code == 401
    assert missing.value.headers == {"WWW-Authenticate": "ApiKey"}

    with pytest.raises(HTTPException) as invalid:
        await auth.require_api_key("invalid-key")
    assert invalid.value.status_code == 403


@pytest.mark.asyncio
async def test_require_api_key_and_write_access_return_registered_key():
    auth.register_api_key("read-key", name="reader", read_only=True)
    auth.register_api_key("write-key", name="writer")

    read_info = await auth.require_api_key("read-key")
    assert read_info["name"] == "reader"
    with pytest.raises(HTTPException) as read_only:
        await auth.require_write_api_key(read_info)
    assert read_only.value.status_code == 403

    write_info = await auth.require_api_key("write-key")
    assert await auth.require_write_api_key(write_info) == write_info


@pytest.mark.asyncio
async def test_auth_middleware_allows_public_paths_and_open_development_mode():
    call_next = AsyncMock(return_value=JSONResponse({"ok": True}))

    public_response = await auth.auth_middleware(_request("/health/details"), call_next)
    open_response = await auth.auth_middleware(_request(), call_next)

    assert public_response.status_code == 200
    assert open_response.status_code == 200
    assert call_next.await_count == 2


@pytest.mark.asyncio
async def test_auth_middleware_rejects_missing_and_invalid_keys():
    auth.register_api_key("valid-key")
    call_next = AsyncMock(return_value=JSONResponse({"ok": True}))

    missing = await auth.auth_middleware(_request(), call_next)
    invalid = await auth.auth_middleware(_request(api_key="invalid-key"), call_next)

    assert missing.status_code == 401
    assert missing.headers["www-authenticate"] == "ApiKey"
    assert invalid.status_code == 403
    call_next.assert_not_awaited()


@pytest.mark.asyncio
async def test_auth_middleware_exposes_valid_key_to_downstream_handler():
    auth.register_api_key("valid-key", name="integration")

    async def call_next(request: Request):
        return JSONResponse({"key_name": request.state.api_key["name"]})

    response = await auth.auth_middleware(_request(api_key="valid-key"), call_next)

    assert response.status_code == 200
    assert response.body == b'{"key_name":"integration"}'


def test_init_auth_loads_all_supported_environment_formats(monkeypatch):
    monkeypatch.setenv("API_KEY", "default-key")
    monkeypatch.setenv("API_KEY_READ_ONLY", "read-key")
    monkeypatch.setenv(
        "API_KEYS_EXTRA",
        "extra-one, extra-two:deploy, extra-three:auditor:readonly, ,",
    )

    auth.init_auth()

    assert auth.get_api_key_info("default-key") == {
        "name": "default",
        "read_only": False,
    }
    assert auth.get_api_key_info("read-key") == {
        "name": "read-only",
        "read_only": True,
    }
    assert auth.get_api_key_info("extra-one") == {
        "name": "key-extra-",
        "read_only": False,
    }
    assert auth.get_api_key_info("extra-two") == {
        "name": "deploy",
        "read_only": False,
    }
    assert auth.get_api_key_info("extra-three") == {
        "name": "auditor",
        "read_only": True,
    }


def test_init_auth_keeps_store_empty_when_environment_is_not_configured(monkeypatch):
    for variable in ("API_KEY", "API_KEY_READ_ONLY", "API_KEYS_EXTRA"):
        monkeypatch.delenv(variable, raising=False)

    auth.init_auth()

    assert auth._API_KEYS == {}
