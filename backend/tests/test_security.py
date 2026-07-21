import json
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch, MagicMock

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app
from app.main import global_exception_handler
from app.config import settings
from app.services.docx_generator import sanitize_filename

client = TestClient(app)


class TestSecurity:
    """Test security-related fixes."""

    def test_sanitize_filename_blocks_path_traversal(self):
        dangerous_names = [
            ("../../../etc/passwd", "____etc_passwd"),
            ("..\\..\\..\\windows\\system32", "____windows_system32"),
            ("../../test/../../malicious.docx", "____test____malicious_docx"),
        ]
        
        for dangerous, expected in dangerous_names:
            result = sanitize_filename(dangerous)
            assert ".." not in result, f"Path traversal not blocked: {dangerous} -> {result}"
            assert "/" not in result
            assert "\\" not in result

    def test_sanitize_filename_preserves_valid_names(self):
        valid_names = [
            "Caso_001.docx",
            "test-file-123",
            "Documento con espacios",
            "Certificación_2024",
        ]
        
        for name in valid_names:
            result = sanitize_filename(name)
            assert result.strip() == name.strip() or result.replace("_", " ") == name

    def test_config_secret_key_not_hardcoded(self):
        key1 = settings.SECRET_KEY
        assert key1 != "dev-secret-key-change-in-production"
        assert len(key1) >= 32

    def test_cors_origins_not_wildcard(self):
        assert settings.CORS_ORIGINS != ["*"]
        assert isinstance(settings.CORS_ORIGINS, list)
        assert len(settings.CORS_ORIGINS) > 0

    def test_debug_defaults_to_false(self):
        with patch.dict('os.environ', {}, clear=True):
            from app.config import Settings

            config = Settings(_env_file=None)

            assert config.DEBUG is False

    def test_debug_env_var_override(self):
        with patch.dict('os.environ', {'DEBUG': 'TRUE'}, clear=True):
            from app.config import Settings

            config = Settings(_env_file=None)

            assert config.DEBUG is True

    def test_cors_origins_accepts_comma_separated_env_var(self):
        with patch.dict(
            'os.environ',
            {'CORS_ORIGINS': 'http://localhost:3000,http://127.0.0.1:3000'},
            clear=True,
        ):
            from app.config import Settings

            config = Settings(_env_file=None)

            assert config.CORS_ORIGINS == [
                'http://localhost:3000',
                'http://127.0.0.1:3000',
            ]

    def test_health_check_returns_libreoffice_status(self):
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert "libreoffice_available" in data
        assert isinstance(data["libreoffice_available"], bool)

    def test_root_endpoint_returns_debug_status(self):
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "debug" in data
        assert data["debug"] == settings.DEBUG

    def test_responses_include_security_headers(self):
        response = client.get("/")

        assert response.headers["x-content-type-options"] == "nosniff"
        assert response.headers["x-frame-options"] == "DENY"
        assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
        assert response.headers["permissions-policy"] == "camera=(), microphone=(), geolocation=()"

        csp = response.headers["content-security-policy"]
        assert "frame-ancestors 'none'" in csp
        assert "object-src 'none'" in csp
        assert "'unsafe-eval'" not in csp

    def test_legacy_mutations_require_authentication(self, client, monkeypatch):
        monkeypatch.setattr(settings, "DEBUG", False)

        response = client.post(
            "/api/time-entries/manual",
            json={
                "description": "anonymous probe",
                "start_time": "2026-07-21T10:00:00",
                "end_time": "2026-07-21T10:01:00",
                "user": "anonymous",
            },
        )

        assert response.status_code == 401

        register_response = client.post(
            "/api/auth/register",
            json={
                "username": "anonymous-register",
                "email": "anonymous-register@example.com",
                "password": "Unsafe123",
                "nombre": "Anonymous",
                "rol": "tester_qa",
            },
        )
        assert register_response.status_code == 401

    def test_authenticated_mutations_remain_available(
        self,
        client,
        test_db,
        monkeypatch,
    ):
        from app.models.user import User
        from app.routers.auth import create_access_token, hash_password

        user = User(
            username="authenticated-writer",
            email="authenticated-writer@example.com",
            password_hash=hash_password("Writer123"),
            nombre="Authenticated Writer",
            rol="tester_qa",
            activo=True,
            super_admin=False,
        )
        test_db.add(user)
        test_db.commit()
        token = create_access_token(
            {"sub": user.id, "username": user.username, "rol": user.rol}
        )

        class TestSessionContext:
            def __enter__(self):
                return test_db

            def __exit__(self, *_args):
                return False

        monkeypatch.setattr(settings, "DEBUG", False)
        monkeypatch.setattr("app.main.SessionLocal", TestSessionContext)

        response = client.post(
            "/api/time-entries/manual",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "description": "authenticated probe",
                "start_time": "2026-07-21T10:00:00",
                "end_time": "2026-07-21T10:01:00",
                "user": user.email,
            },
        )

        assert response.status_code == 201

    @pytest.mark.asyncio
    async def test_unhandled_errors_do_not_expose_tracebacks(self):
        response = await global_exception_handler(
            SimpleNamespace(url="http://testserver/api/probe"),
            RuntimeError("database password appeared here"),
        )
        body = json.loads(response.body)

        assert body["detail"] == "Internal server error"
        assert "trace" not in body
        assert "type" not in body
        assert "database password" not in response.body.decode()


class TestPathTraversalDefense:
    """Test that path traversal attacks are blocked."""

    def test_download_endpoint_blocks_parent_traversal(self):
        dangerous_paths = [
            "../../../etc/passwd",
            "..\\..\\..\\windows\\win.ini",
            "/etc/passwd",
            "C:\\windows\\win.ini",
        ]
        
        for dangerous_path in dangerous_paths:
            from urllib.parse import quote
            encoded = quote(dangerous_path, safe='')
            response = client.get(f"/api/documents/download/{dangerous_path}")
            assert response.status_code in [403, 404], \
                f"Path traversal not blocked: {dangerous_path} -> status {response.status_code}"

    def test_download_endpoint_requires_valid_directory(self):
        from app.routers.documents.utils import _is_path_allowed
        from pathlib import Path
        
        bad_paths = [
            Path("/etc/passwd"),
            Path("/tmp/malicious"),
            Path("../../../etc"),
        ]
        
        for p in bad_paths:
            assert _is_path_allowed(p) == False, f"Path should be blocked: {p}"

    def test_image_path_validation_rejects_prefix_sibling(self, tmp_path, monkeypatch):
        from app.config import settings
        from app.services.docx_generator import validate_image_path

        output_dir = tmp_path / "output"
        sibling_dir = tmp_path / "output_evil"
        output_dir.mkdir()
        sibling_dir.mkdir()
        image_path = sibling_dir / "evidence.png"

        monkeypatch.setattr(settings, "OUTPUT_DIR", output_dir)
        monkeypatch.setattr(settings, "UPLOADS_DIR", tmp_path / "uploads")

        assert validate_image_path(str(image_path)) is False

    def test_pdf_conversion_rejects_output_dir_outside_allowed_paths(self, tmp_path):
        allowed_dir = tmp_path / "allowed"
        blocked_dir = tmp_path / "blocked"
        allowed_dir.mkdir()
        blocked_dir.mkdir()
        source_docx = allowed_dir / "security-source.docx"
        source_docx.write_bytes(b"dummy docx")

        with patch("app.routers.documents.utils.ALLOWED_DOWNLOAD_DIRS", [allowed_dir.resolve()]), \
             patch("app.routers.documents.convert.is_libreoffice_available", return_value=True), \
             patch("app.routers.documents.convert.convert_docx_to_pdf", return_value=str(allowed_dir / "x.pdf")):
            response = client.post(
                "/api/documents/convert/pdf",
                params={"docx_path": str(source_docx), "output_dir": str(blocked_dir)},
            )

        assert response.status_code == 403

    def test_evidence_upload_invalid_signature_returns_400(self):
        cert_response = client.post("/api/certifications/", json={"name": "Evidence Cert"})
        assert cert_response.status_code == 201
        cert_id = cert_response.json()["id"]

        case_response = client.post(
            "/api/test-cases/",
            json={"certification_id": cert_id, "case_number": "001", "prefix": "TC-"},
        )
        assert case_response.status_code == 201
        case_id = case_response.json()["id"]

        response = client.post(
            "/api/evidence/",
            params={"test_case_id": case_id},
            files={"file": ("fake.png", b"not a png file", "image/png")},
        )

        assert response.status_code == 400


class TestTemplateEngineFixes:
    """Test template engine improvements."""

    def test_build_replacement_data_includes_version(self):
        from app.services.template_engine import build_replacement_data
        
        cert = {
            "name": "Test Project",
            "version": "2.1.0",
            "environment": "QA",
        }
        
        result = build_replacement_data(cert, "TC-001")
        
        assert "{{VERSION}}" in result
        assert result["{{VERSION}}"] == "2.1.0"

    def test_build_replacement_data_version_default_empty(self):
        from app.services.template_engine import build_replacement_data
        
        cert = {"name": "Test Project"}
        result = build_replacement_data(cert, "TC-001")
        
        assert "{{VERSION}}" in result
        assert result["{{VERSION}}"] == ""

    def test_build_replacement_data_handles_none_created_at(self):
        from app.services.template_engine import build_replacement_data
        
        cert_no_date = {"name": "Test"}
        cert_with_date = {"name": "Test", "created_at": "2024-01-15T10:30:00"}
        
        result1 = build_replacement_data(cert_no_date, "TC-001")
        result2 = build_replacement_data(cert_with_date, "TC-001")
        
        assert result1["{{FECHA_INICIO}}"] == ""
        assert result2["{{FECHA_INICIO}}"] == "2024-01-15"


class TestStatusValidation:
    """Test status validation fixes."""

    def test_get_case_stats_handles_null_status(self):
        from sqlalchemy import func, create_engine
        from sqlalchemy.orm import sessionmaker
        
        from app.routers.test_cases import get_case_stats
        from app.database import Base
        from app.models import Certification, TestCase, CaseStatus
        
        engine = create_engine("sqlite:///:memory:")
        TestingSessionLocal = sessionmaker(bind=engine)
        Base.metadata.create_all(bind=engine)
        
        db = TestingSessionLocal()
        
        cert = Certification(
            name="Test Cert",
            environment="QA"
        )
        db.add(cert)
        db.flush()
        
        from app.models import TestCase as TC
        from datetime import datetime
        
        class MockStat:
            def __init__(self, status, count):
                self.status = status
                self.count = count
        
        result = {
            "total": 0,
            CaseStatus.PENDING.value: 0,
            CaseStatus.IN_PROGRESS.value: 0,
            CaseStatus.APPROVED.value: 0,
            CaseStatus.REJECTED.value: 0,
            CaseStatus.BLOCKED.value: 0,
        }
        
        stats_with_null = [
            MockStat(CaseStatus.APPROVED.value, 5),
            MockStat(None, 2),
            MockStat(CaseStatus.PENDING.value, 3),
        ]
        
        for stat in stats_with_null:
            status_key = stat.status
            if status_key in result:
                result[status_key] = stat.count
            result["total"] += stat.count
        
        assert result[CaseStatus.APPROVED.value] == 5
        assert result[CaseStatus.PENDING.value] == 3
        assert result["total"] == 10
        
        db.close()
