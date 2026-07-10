import sys
import uuid
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app

client = TestClient(app)


def _unique_key(base: str) -> str:
    return f"{base}-{uuid.uuid4().hex[:4]}"


class TestDashboardAPI:
    def test_get_dashboard_stats(self):
        response = client.get("/api/dashboard/stats")
        assert response.status_code == 200
        data = response.json()
        
        assert "total_spaces" in data
        assert "total_pages" in data
        assert "total_certifications" in data
        assert "total_test_cases" in data
        assert "approved_cases" in data
        assert "pending_cases" in data
        assert "approval_rate" in data

    def test_stats_returns_numbers(self):
        response = client.get("/api/dashboard/stats")
        data = response.json()
        
        assert isinstance(data["total_spaces"], int)
        assert isinstance(data["total_pages"], int)
        assert isinstance(data["total_certifications"], int)
        assert isinstance(data["total_test_cases"], int)
        assert isinstance(data["approved_cases"], int)
        assert isinstance(data["pending_cases"], int)
        assert isinstance(data["approval_rate"], (int, float))

    def test_get_recent_activity(self):
        response = client.get("/api/dashboard/recent-activity")
        assert response.status_code == 200
        data = response.json()
        
        assert "recent_certifications" in data
        assert "recent_pages" in data
        assert isinstance(data["recent_certifications"], list)
        assert isinstance(data["recent_pages"], list)

    def test_dashboard_with_data(self):
        space_key = _unique_key("DASH")
        space_response = client.post(
            "/api/spaces/",
            json={
                "key": space_key,
                "name": "Dashboard Space",
                "is_public": False,
            },
        )
        assert space_response.status_code == 201
        space_id = space_response.json()["id"]
        
        cert_response = client.post(
            "/api/certifications/",
            json={
                "name": "Dashboard Cert",
                "space_id": space_id,
            },
        )
        assert cert_response.status_code == 201
        cert_id = cert_response.json()["id"]
        
        client.post(
            "/api/test-cases/batch",
            json={
                "certification_id": cert_id,
                "prefix": "TC-",
                "count": 10,
                "digits": 3,
            },
        )
        
        response = client.get("/api/dashboard/stats")
        data = response.json()
        
        assert data["total_spaces"] >= 1
        assert data["total_certifications"] >= 1
        assert data["total_test_cases"] >= 10

    def test_space_dashboard_empty_space(self):
        key = _unique_key("SD1")
        space_resp = client.post("/api/spaces/", json={"key": key, "name": "Empty Space"})
        assert space_resp.status_code == 201
        space_id = space_resp.json()["id"]

        resp = client.get(f"/api/dashboard/space/{space_id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_certifications"] == 0
        assert data["total_test_cases"] == 0
        assert data["approval_rate"] == 0.0
        assert data["certifications"] == []
        assert data["recent_tasks"] == []

    def test_space_dashboard_with_data(self):
        key = _unique_key("SD2")
        space_resp = client.post("/api/spaces/", json={"key": key, "name": "Full Space"})
        assert space_resp.status_code == 201
        space_id = space_resp.json()["id"]

        cert_resp = client.post(
            "/api/certifications/",
            json={"name": "Space Cert 1", "space_id": space_id},
        )
        cert_id = cert_resp.json()["id"]

        client.post(
            "/api/test-cases/batch",
            json={"certification_id": cert_id, "prefix": "TC-", "count": 5, "digits": 2},
        )

        client.post(
            "/api/tasks/",
            json={
                "certification_id": cert_id,
                "title": "Test task in space",
                "status": "pending",
                "priority": "high",
            },
        )

        resp = client.get(f"/api/dashboard/space/{space_id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_certifications"] == 1
        assert data["total_test_cases"] == 5
        assert len(data["certifications"]) == 1
        assert data["certifications"][0]["name"] == "Space Cert 1"
        assert data["certifications"][0]["total_cases"] == 5
        assert len(data["recent_tasks"]) == 1
        assert data["recent_tasks"][0]["title"] == "Test task in space"
        assert data["recent_tasks"][0]["certification_name"] == "Space Cert 1"

    def test_space_dashboard_not_found(self):
        response = client.get("/api/dashboard/space/999999")
        assert response.status_code == 404
