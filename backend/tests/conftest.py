import os
import sys
import tempfile
from pathlib import Path
from typing import Generator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

# Tests intentionally use the local authentication bypass; deployed settings stay secure.
os.environ["DEBUG"] = "true"

from app.database import Base, get_db
from app.main import app


@pytest.fixture(scope="function", autouse=True)
def test_db():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test.db"
        engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
        TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        Base.metadata.create_all(bind=engine)
        
        db = TestingSessionLocal()
        app.dependency_overrides[get_db] = lambda: db
        try:
            yield db
        finally:
            app.dependency_overrides.clear()
            db.close()
            engine.dispose()


@pytest.fixture(scope="function")
def client(test_db):
    yield TestClient(app)


@pytest.fixture(scope="function")
def temp_dir():
    with tempfile.TemporaryDirectory() as tmpdir:
        yield Path(tmpdir)
