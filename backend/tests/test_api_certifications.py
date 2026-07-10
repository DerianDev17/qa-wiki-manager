import sys
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app

client = TestClient(app)


class TestCertificationsAPI:
    def test_get_certifications_empty(self):
        response = client.get("/api/certifications/")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_create_certification(self):
        response = client.post(
            "/api/certifications/",
            json={
                "name": "Test Certification",
                "environment": "QA",
                "version": "1.0",
                "terminal_type": "ATM",
                "responsible": "QA Team",
                "description": "Test description",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Certification"
        assert data["environment"] == "QA"
        assert "id" in data

    def test_get_certification_by_id(self):
        create_response = client.post(
            "/api/certifications/",
            json={
                "name": "Get Test",
                "environment": "UAT",
            },
        )
        cert_id = create_response.json()["id"]
        
        response = client.get(f"/api/certifications/{cert_id}")
        assert response.status_code == 200
        assert response.json()["id"] == cert_id

    def test_get_certification_not_found(self):
        response = client.get("/api/certifications/999999")
        assert response.status_code == 404

    def test_update_certification(self):
        create_response = client.post(
            "/api/certifications/",
            json={
                "name": "Original Name",
                "environment": "QA",
            },
        )
        cert_id = create_response.json()["id"]
        
        update_response = client.put(
            f"/api/certifications/{cert_id}",
            json={
                "name": "Updated Name",
                "version": "2.0",
            },
        )
        assert update_response.status_code == 200
        assert update_response.json()["name"] == "Updated Name"
        assert update_response.json()["version"] == "2.0"

    def test_delete_certification(self):
        create_response = client.post(
            "/api/certifications/",
            json={
                "name": "To Delete",
            },
        )
        cert_id = create_response.json()["id"]
        
        delete_response = client.delete(f"/api/certifications/{cert_id}")
        assert delete_response.status_code == 204


class TestTestCasesAPI:
    def create_test_certification(self):
        response = client.post(
            "/api/certifications/",
            json={
                "name": "Cases Test Cert",
            },
        )
        return response.json()

    def test_get_test_cases_empty(self):
        cert = self.create_test_certification()
        response = client.get(f"/api/test-cases/?certification_id={cert['id']}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_create_test_case(self):
        cert = self.create_test_certification()
        
        response = client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert["id"],
                "case_number": "001",
                "prefix": "TC-",
                "status": "pending",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["case_number"] == "001"
        assert data["prefix"] == "TC-"

    def test_get_case_stats(self):
        cert = self.create_test_certification()
        cert_id = cert["id"]
        
        client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert_id,
                "case_number": "001",
                "prefix": "TC-",
                "status": "approved",
            },
        )
        client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert_id,
                "case_number": "002",
                "prefix": "TC-",
                "status": "pending",
            },
        )
        
        response = client.get(f"/api/test-cases/stats/{cert_id}")
        assert response.status_code == 200
        stats = response.json()
        assert stats["total"] == 2
        assert stats["approved"] == 1
        assert stats["pending"] == 1

    def test_create_test_cases_batch(self):
        cert = self.create_test_certification()
        
        response = client.post(
            "/api/test-cases/batch",
            json={
                "certification_id": cert["id"],
                "prefix": "BATCH-",
                "count": 5,
                "digits": 4,
                "start_index": 1,
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["created"] == 5

    def test_update_test_case_status(self):
        cert = self.create_test_certification()
        
        create_response = client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert["id"],
                "case_number": "001",
                "prefix": "TC-",
                "status": "pending",
            },
        )
        case_id = create_response.json()["id"]
        
        update_response = client.put(
            f"/api/test-cases/{case_id}",
            json={
                "status": "approved",
            },
        )
        assert update_response.status_code == 200
        assert update_response.json()["status"] == "approved"

    def test_get_test_case_by_id(self):
        cert = self.create_test_certification()
        
        create_response = client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert["id"],
                "case_number": "001",
                "prefix": "TC-",
                "req_xml": "<test>data</test>",
            },
        )
        case_id = create_response.json()["id"]
        
        response = client.get(f"/api/test-cases/{case_id}")
        assert response.status_code == 200
        assert response.json()["req_xml"] == "<test>data</test>"

    def test_delete_test_case(self):
        cert = self.create_test_certification()
        
        create_response = client.post(
            "/api/test-cases/",
            json={
                "certification_id": cert["id"],
                "case_number": "001",
                "prefix": "TC-",
            },
        )
        case_id = create_response.json()["id"]
        
        delete_response = client.delete(f"/api/test-cases/{case_id}")
        assert delete_response.status_code == 204
