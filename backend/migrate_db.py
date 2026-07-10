import sqlite3
import os
from pathlib import Path

# Prefer the application's configured DATA_DIR when available so migrations
# target the same database as the app. Fall back to the script-local
# `backend/data/qa_wiki.db` path if the import fails (e.g., running standalone).
try:
    from app.config import settings
    db_path = str(settings.DATA_DIR / "qa_wiki.db")
except Exception:
    db_path = os.path.join(os.path.dirname(__file__), "data", "qa_wiki.db")

if not os.path.exists(db_path):
    print(f"Database not found at {db_path}")
    exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

cursor.execute("PRAGMA table_info(spaces)")
space_columns = [col[1] for col in cursor.fetchall()]

space_migrations = [
    ("status", "VARCHAR(20) NOT NULL DEFAULT 'active'"),
    ("owner_id", "INTEGER REFERENCES users(id)"),
    ("start_date", "VARCHAR(20)"),
    ("end_date", "VARCHAR(20)"),
    ("tags", "JSON"),
    ("banner_url", "VARCHAR(500)"),
]

for col_name, col_def in space_migrations:
    if col_name not in space_columns:
        cursor.execute(f"ALTER TABLE spaces ADD COLUMN {col_name} {col_def}")
        print(f"Added column '{col_name}' to spaces table")
    else:
        print(f"Column '{col_name}' already exists in spaces")

cursor.execute("PRAGMA table_info(test_cases)")
columns = [col[1] for col in cursor.fetchall()]

if "sheet_name" not in columns:
    cursor.execute("ALTER TABLE test_cases ADD COLUMN sheet_name VARCHAR(255)")
    print("Added column 'sheet_name' to test_cases table")
else:
    print("Column 'sheet_name' already exists")

if "case_name" not in columns:
    cursor.execute("ALTER TABLE test_cases ADD COLUMN case_name VARCHAR(255)")
    print("Added column 'case_name' to test_cases table")
else:
    print("Column 'case_name' already exists")

if "tasks" not in [row[0] for row in cursor.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]:
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            certification_id INTEGER NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            status VARCHAR(50) NOT NULL DEFAULT 'pending',
            priority VARCHAR(50) NOT NULL DEFAULT 'medium',
            due_date DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    print("Created 'tasks' table")
else:
    print("Table 'tasks' already exists")

conn.commit()
conn.close()
print("Migration complete")
