import sqlite3
from pathlib import Path

db_path = Path(__file__).parent.parent / "data" / "qa_wiki.db"
conn = sqlite3.connect(str(db_path))
conn.execute("PRAGMA foreign_keys=OFF")
cursor = conn.cursor()

print("=" * 60)
print("MIGRATION: Add CASCADE DELETE to space_id foreign keys")
print("=" * 60)

cursor.execute("PRAGMA foreign_key_list(certifications)")
cert_fk = cursor.fetchall()
print(f"\ncertifications space_id foreign key: {cert_fk}")

cursor.execute("PRAGMA foreign_key_list(gti_certifications)")
gti_fk = cursor.fetchall()
print(f"gti_certifications space_id foreign key: {gti_fk}")

needs_migration = False
for row in cert_fk:
    if row[4] != "CASCADE":
        needs_migration = True
        print(f"  -> certifications needs CASCADE (currently: {row[4]})")

for row in gti_fk:
    if row[4] != "CASCADE":
        needs_migration = True
        print(f"  -> gti_certifications needs CASCADE (currently: {row[4]})")

if not needs_migration:
    print("\nNo migrations needed - CASCADE already set on all")
    conn.close()
    exit(0)

print("\n" + "=" * 60)
print("PROCEEDING WITH MIGRATION")
print("=" * 60)

def migrate_table(table_name, new_on_delete):
    print(f"\nMigrating {table_name}...")
    
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = [row[1] for row in cursor.fetchall()]
    print(f"  Columns: {columns}")
    
    cursor.execute(f"SELECT sql FROM sqlite_master WHERE type='table' AND name='{table_name}'")
    create_sql = cursor.fetchone()[0]
    print(f"  Current CREATE:\n{create_sql}\n")
    
    new_create = create_sql.replace(
        f'REFERENCES spaces (id) ON DELETE SET NULL',
        f'REFERENCES spaces (id) ON DELETE CASCADE'
    ).replace(
        f'REFERENCES spaces (id)',
        f'REFERENCES spaces (id) ON DELETE CASCADE'
    )
    
    if new_create == create_sql:
        print(f"  → No change needed")
        return
    
    print(f"  New CREATE:\n{new_create}\n")
    
    cursor.execute("BEGIN EXCLUSIVE TRANSACTION")
    try:
        cursor.execute(f"ALTER TABLE {table_name} RENAME TO {table_name}_old")
        cursor.execute(new_create)
        
        cols_str = ", ".join(columns)
        cursor.execute(f"INSERT INTO {table_name} ({cols_str}) SELECT {cols_str} FROM {table_name}_old")
        cursor.execute(f"DROP TABLE {table_name}_old")
        cursor.execute("COMMIT")
        print(f"  [OK] {table_name} migrated successfully")
    except Exception as e:
        cursor.execute("ROLLBACK")
        print(f"  [ERROR] {table_name}: {e}")
        raise

for row in cert_fk:
    if row[4] != "CASCADE":
        migrate_table("certifications", "CASCADE")

for row in gti_fk:
    if row[4] != "CASCADE":
        migrate_table("gti_certifications", "CASCADE")

print("\n" + "=" * 60)
print("VERIFICATION")
print("=" * 60)

cursor.execute("PRAGMA foreign_key_list(certifications)")
print(f"\ncertifications FK: {cursor.fetchall()}")

cursor.execute("PRAGMA foreign_key_list(gti_certifications)")
print(f"gti_certifications FK: {cursor.fetchall()}")

conn.close()
print("\n" + "=" * 60)
print("MIGRATION COMPLETE")
print("=" * 60)