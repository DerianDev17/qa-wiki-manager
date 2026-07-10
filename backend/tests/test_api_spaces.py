import sys
import uuid
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app

client = TestClient(app)


def _unique_key(base: str) -> str:
    return f"{base}-{uuid.uuid4().hex[:4]}"


class TestSpacesAPI:
    def test_root_endpoint(self):
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "name" in data
        assert "version" in data

    def test_health_endpoint(self):
        response = client.get("/health")
        assert response.status_code == 200

    def test_get_spaces_empty(self):
        response = client.get("/api/spaces/")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_create_space(self):
        response = client.post(
            "/api/spaces/",
            json={
                "key": _unique_key("TEST"),
                "name": "Test Space",
                "description": "Test description",
                "icon": "📁",
                "color": "#3b82f6",
                "is_public": False,
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Space"
        assert "id" in data

    def test_create_space_duplicate_key(self):
        dup_key = _unique_key("DUP")
        client.post(
            "/api/spaces/",
            json={
                "key": dup_key,
                "name": "First",
                "is_public": False,
            },
        )
        
        response = client.post(
            "/api/spaces/",
            json={
                "key": dup_key,
                "name": "Second",
                "is_public": False,
            },
        )
        assert response.status_code == 400

    def test_get_space_by_id(self):
        create_response = client.post(
            "/api/spaces/",
            json={
                "key": _unique_key("GET"),
                "name": "Get Test",
                "is_public": False,
            },
        )
        assert create_response.status_code == 201
        space_id = create_response.json()["id"]
        
        response = client.get(f"/api/spaces/{space_id}")
        assert response.status_code == 200
        assert response.json()["id"] == space_id

    def test_get_space_not_found(self):
        response = client.get("/api/spaces/999999")
        assert response.status_code == 404

    def test_update_space(self):
        create_response = client.post(
            "/api/spaces/",
            json={
                "key": _unique_key("UPD"),
                "name": "Original Name",
                "is_public": False,
            },
        )
        assert create_response.status_code == 201
        space_id = create_response.json()["id"]
        
        update_response = client.put(
            f"/api/spaces/{space_id}",
            json={
                "name": "Updated Name",
                "description": "New description",
            },
        )
        assert update_response.status_code == 200
        assert update_response.json()["name"] == "Updated Name"

    def test_delete_space(self):
        create_response = client.post(
            "/api/spaces/",
            json={
                "key": _unique_key("DEL"),
                "name": "To Delete",
                "is_public": False,
            },
        )
        assert create_response.status_code == 201
        space_id = create_response.json()["id"]
        
        delete_response = client.delete(f"/api/spaces/{space_id}")
        assert delete_response.status_code == 204
        
        get_response = client.get(f"/api/spaces/{space_id}")
        assert get_response.status_code == 404
