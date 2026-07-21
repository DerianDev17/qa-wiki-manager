import argparse
import re
import sqlite3
from datetime import datetime
from pathlib import Path


LEGACY_FOREIGN_KEY_TARGETS = {
    "certifications_old": "certifications",
    "gti_certifications_old": "gti_certifications",
}
SAFE_ORPHAN_DELETES = {
    ("page_versions", "page_id", "pages"),
}


def _quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def _table_names(connection: sqlite3.Connection) -> list[str]:
    return [
        row[0]
        for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
        )
    ]


def _replace_create_table_name(create_sql: str, replacement: str) -> str:
    pattern = re.compile(
        r"^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:\"[^\"]+\"|`[^`]+`|\[[^\]]+\]|[^\s(]+)",
        flags=re.IGNORECASE,
    )
    rewritten, count = pattern.subn(
        f"CREATE TABLE {_quote_identifier(replacement)}",
        create_sql,
        count=1,
    )
    if count != 1:
        raise RuntimeError(f"Could not rewrite CREATE TABLE statement for {replacement}")
    return rewritten


def _rebuild_table(
    connection: sqlite3.Connection,
    table_name: str,
    transform_sql,
) -> None:
    row = connection.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table_name,),
    ).fetchone()
    if row is None or not row[0]:
        raise RuntimeError(f"Table not found: {table_name}")

    create_sql = transform_sql(row[0])
    temporary_name = f"__repair_{table_name}"
    temporary_sql = _replace_create_table_name(create_sql, temporary_name)
    quoted_table = _quote_identifier(table_name)
    quoted_temporary = _quote_identifier(temporary_name)

    columns = [
        row[1]
        for row in connection.execute(f"PRAGMA table_info({quoted_table})")
    ]
    quoted_columns = ", ".join(_quote_identifier(column) for column in columns)
    secondary_objects = connection.execute(
        """
        SELECT type, sql
        FROM sqlite_master
        WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL
        ORDER BY type, name
        """,
        (table_name,),
    ).fetchall()

    connection.execute(f"DROP TABLE IF EXISTS {quoted_temporary}")
    connection.execute(temporary_sql)
    connection.execute(
        f"INSERT INTO {quoted_temporary} ({quoted_columns}) "
        f"SELECT {quoted_columns} FROM {quoted_table}"
    )
    connection.execute(f"DROP TABLE {quoted_table}")
    connection.execute(
        f"ALTER TABLE {quoted_temporary} RENAME TO {quoted_table}"
    )

    for _, object_sql in secondary_objects:
        connection.execute(object_sql)


def _ensure_space_cascade(connection: sqlite3.Connection, table_name: str) -> bool:
    rows = connection.execute(
        f"PRAGMA foreign_key_list({_quote_identifier(table_name)})"
    ).fetchall()
    space_fk = next(
        (row for row in rows if row[2] == "spaces" and row[3] == "space_id"),
        None,
    )
    if space_fk is None or space_fk[6].upper() == "CASCADE":
        return False

    reference_pattern = re.compile(
        r"REFERENCES\s+[\"`\[]?spaces[\"`\]]?\s*\(\s*[\"`\[]?id[\"`\]]?\s*\)"
        r"(?:\s+ON\s+DELETE\s+(?:SET\s+NULL|CASCADE|RESTRICT|NO\s+ACTION))?",
        flags=re.IGNORECASE,
    )

    def transform(create_sql: str) -> str:
        rewritten, count = reference_pattern.subn(
            "REFERENCES spaces (id) ON DELETE CASCADE",
            create_sql,
            count=1,
        )
        if count != 1:
            raise RuntimeError(f"Could not update space_id cascade for {table_name}")
        return rewritten

    _rebuild_table(connection, table_name, transform)
    return True


def _repair_legacy_targets(connection: sqlite3.Connection) -> list[str]:
    repaired: list[str] = []
    existing_tables = set(_table_names(connection))

    for table_name in sorted(existing_tables):
        foreign_keys = connection.execute(
            f"PRAGMA foreign_key_list({_quote_identifier(table_name)})"
        ).fetchall()
        replacements = {
            row[2]: LEGACY_FOREIGN_KEY_TARGETS[row[2]]
            for row in foreign_keys
            if row[2] in LEGACY_FOREIGN_KEY_TARGETS
            and LEGACY_FOREIGN_KEY_TARGETS[row[2]] in existing_tables
        }
        if not replacements:
            continue

        def transform(create_sql: str, replacements=replacements) -> str:
            for old_target, target in replacements.items():
                create_sql = re.sub(
                    rf"\b{re.escape(old_target)}\b",
                    target,
                    create_sql,
                    flags=re.IGNORECASE,
                )
            return create_sql

        _rebuild_table(connection, table_name, transform)
        repaired.append(table_name)

    return repaired


def _repair_orphans(connection: sqlite3.Connection) -> dict[str, int]:
    repaired = {"deleted": 0, "nulled": 0}
    violations = connection.execute("PRAGMA foreign_key_check").fetchall()

    for table_name, row_id, parent_name, foreign_key_id in violations:
        if parent_name not in _table_names(connection):
            raise RuntimeError(
                f"Foreign key from {table_name} still targets missing table {parent_name}"
            )

        quoted_table = _quote_identifier(table_name)
        foreign_keys = connection.execute(
            f"PRAGMA foreign_key_list({quoted_table})"
        ).fetchall()
        foreign_key = next(
            (row for row in foreign_keys if row[0] == foreign_key_id),
            None,
        )
        if foreign_key is None:
            raise RuntimeError(f"Foreign key {foreign_key_id} not found on {table_name}")

        child_column = foreign_key[3]
        on_delete = foreign_key[6].upper()
        column_info = {
            row[1]: row
            for row in connection.execute(f"PRAGMA table_info({quoted_table})")
        }
        is_nullable = column_info[child_column][3] == 0

        if on_delete == "SET NULL" or is_nullable:
            connection.execute(
                f"UPDATE {quoted_table} SET {_quote_identifier(child_column)} = NULL "
                "WHERE rowid = ?",
                (row_id,),
            )
            repaired["nulled"] += 1
        elif on_delete == "CASCADE" or (
            table_name,
            child_column,
            parent_name,
        ) in SAFE_ORPHAN_DELETES:
            connection.execute(
                f"DELETE FROM {quoted_table} WHERE rowid = ?",
                (row_id,),
            )
            repaired["deleted"] += 1
        else:
            raise RuntimeError(
                f"Cannot safely repair orphan {table_name}.rowid={row_id} "
                f"for foreign key action {on_delete}"
            )

    return repaired


def _backup_database(database_path: Path) -> Path:
    backup_dir = database_path.parent / "backups"
    backup_dir.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_path = backup_dir / f"{database_path.stem}_before_fk_repair_{timestamp}.db"

    with sqlite3.connect(database_path) as source, sqlite3.connect(backup_path) as target:
        source.backup(target)
    return backup_path


def repair_database(
    database_path: str | Path,
    *,
    create_backup: bool = True,
) -> dict[str, object]:
    database_path = Path(database_path).resolve()
    if not database_path.exists():
        raise FileNotFoundError(database_path)

    backup_path = _backup_database(database_path) if create_backup else None
    connection = sqlite3.connect(database_path, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys=OFF")
        connection.execute("PRAGMA legacy_alter_table=ON")
        connection.execute("BEGIN EXCLUSIVE")

        cascades_updated = [
            table_name
            for table_name in ("certifications", "gti_certifications")
            if table_name in _table_names(connection)
            and _ensure_space_cascade(connection, table_name)
        ]
        targets_repaired = _repair_legacy_targets(connection)
        orphan_repairs = _repair_orphans(connection)
        violations_after = connection.execute("PRAGMA foreign_key_check").fetchall()
        if violations_after:
            raise RuntimeError(
                f"Foreign key repair left {len(violations_after)} violation(s)"
            )

        connection.commit()
        connection.execute("PRAGMA foreign_keys=ON")
        connection.execute("PRAGMA journal_mode=WAL")

        return {
            "backup_path": str(backup_path) if backup_path else None,
            "cascades_updated": cascades_updated,
            "targets_repaired": targets_repaired,
            "orphans_deleted": orphan_repairs["deleted"],
            "orphans_nulled": orphan_repairs["nulled"],
            "foreign_key_violations_after": len(violations_after),
        }
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def _default_database_path() -> Path:
    try:
        from app.config import settings

        return settings.DATA_DIR / "qa_wiki.db"
    except Exception:
        return Path(__file__).resolve().parent.parent / "data" / "qa_wiki.db"


def main() -> None:
    parser = argparse.ArgumentParser(description="Repair QA Wiki SQLite foreign keys")
    parser.add_argument("--database", type=Path, default=_default_database_path())
    parser.add_argument("--no-backup", action="store_true")
    args = parser.parse_args()

    result = repair_database(args.database, create_backup=not args.no_backup)
    print("Database repair completed")
    for key, value in result.items():
        print(f"{key}: {value}")


if __name__ == "__main__":
    main()
