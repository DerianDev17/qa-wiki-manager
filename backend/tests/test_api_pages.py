import sys
import uuid
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app
from app.database import get_db, Base
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import tempfile
import pytest


@pytest.fixture(autouse=True)
def clean_db():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test.db"
        engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
        TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        Base.metadata.create_all(bind=engine)

        def override_get_db():
            db = TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        yield
        app.dependency_overrides.clear()
        engine.dispose()


client = TestClient(app)


def create_test_space():
    response = client.post(
        "/api/spaces/",
        json={
            "key": f"PAGES-{uuid.uuid4().hex[:6]}",
            "name": "Pages Test Space",
            "is_public": False,
        },
    )
    assert response.status_code == 201, f"create space failed: {response.json()}"
    return response.json()


class TestPagesAPI:
    def test_create_page(self):
        space = create_test_space()
        space_id = space["id"]
        
        response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Test Page",
                "content": "This is the page content",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "Test Page"
        assert data["content"] == "This is the page content"
        assert "id" in data
        assert "slug" in data

    def test_get_pages_by_space(self):
        space = create_test_space()
        space_id = space["id"]
        
        client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Page 1",
            },
        )
        client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Page 2",
            },
        )
        
        response = client.get(f"/api/pages/?space_id={space_id}")
        assert response.status_code == 200
        pages = response.json()
        assert len(pages) == 2

    def test_get_page_by_id(self):
        space = create_test_space()
        space_id = space["id"]
        
        create_response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Get Test Page",
                "content": "Content here",
            },
        )
        page_id = create_response.json()["id"]
        
        response = client.get(f"/api/pages/{page_id}")
        assert response.status_code == 200
        assert response.json()["id"] == page_id

    def test_get_page_not_found(self):
        response = client.get("/api/pages/999999")
        assert response.status_code == 404

    def test_update_page(self):
        space = create_test_space()
        space_id = space["id"]
        
        create_response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Original Title",
                "content": "Original content",
            },
        )
        page_id = create_response.json()["id"]
        
        update_response = client.put(
            f"/api/pages/{page_id}",
            json={
                "title": "Updated Title",
                "content": "Updated content",
            },
        )
        assert update_response.status_code == 200
        assert update_response.json()["title"] == "Updated Title"

    def test_delete_page(self):
        space = create_test_space()
        space_id = space["id"]
        
        create_response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "To Delete",
            },
        )
        page_id = create_response.json()["id"]
        
        delete_response = client.delete(f"/api/pages/{page_id}")
        assert delete_response.status_code == 204

    def test_get_page_tree(self):
        space = create_test_space()
        space_id = space["id"]
        
        response = client.get(f"/api/pages/tree/{space_id}")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_create_nested_page(self):
        space = create_test_space()
        space_id = space["id"]
        
        parent_response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Parent Page",
            },
        )
        parent_id = parent_response.json()["id"]
        
        child_response = client.post(
            "/api/pages/",
            json={
                "space_id": space_id,
                "title": "Child Page",
                "parent_id": parent_id,
            },
        )
        assert child_response.status_code == 201
        assert child_response.json()["parent_id"] == parent_id
