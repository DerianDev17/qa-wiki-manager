import sqlite3

from app.database import _configure_sqlite_connection
from migrate_add_cascade import repair_database


def test_sqlite_connections_enable_foreign_keys():
    connection = sqlite3.connect(":memory:")
    try:
        _configure_sqlite_connection(connection, None)
        assert connection.execute("PRAGMA foreign_keys").fetchone()[0] == 1
    finally:
        connection.close()


def test_repair_database_fixes_legacy_targets_and_orphans(tmp_path):
    database_path = tmp_path / "legacy.db"
    connection = sqlite3.connect(database_path)
    connection.executescript(
        """
        PRAGMA foreign_keys=OFF;
        CREATE TABLE certifications (id INTEGER PRIMARY KEY);
        CREATE TABLE test_cases (
            id INTEGER PRIMARY KEY,
            certification_id INTEGER NOT NULL
                REFERENCES certifications_old(id) ON DELETE CASCADE
        );
        INSERT INTO certifications(id) VALUES (1);
        INSERT INTO test_cases(id, certification_id) VALUES (1, 1);

        CREATE TABLE pages (id INTEGER PRIMARY KEY);
        CREATE TABLE page_versions (
            id INTEGER PRIMARY KEY,
            page_id INTEGER NOT NULL REFERENCES pages(id)
        );
        INSERT INTO page_versions(id, page_id) VALUES (1, 999);

        CREATE TABLE users (id INTEGER PRIMARY KEY);
        CREATE TABLE user_audit_log (
            id INTEGER PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL
        );
        INSERT INTO user_audit_log(id, user_id, actor_id) VALUES (1, 98, 99);
        """
    )
    connection.commit()
    connection.close()

    result = repair_database(database_path, create_backup=False)

    connection = sqlite3.connect(database_path)
    try:
        target = connection.execute("PRAGMA foreign_key_list(test_cases)").fetchone()[2]
        violations = connection.execute("PRAGMA foreign_key_check").fetchall()
        page_versions = connection.execute("SELECT COUNT(*) FROM page_versions").fetchone()[0]
        audit_row = connection.execute(
            "SELECT user_id, actor_id FROM user_audit_log WHERE id = 1"
        ).fetchone()
    finally:
        connection.close()

    assert target == "certifications"
    assert violations == []
    assert page_versions == 0
    assert audit_row == (None, None)
    assert result["foreign_key_violations_after"] == 0
