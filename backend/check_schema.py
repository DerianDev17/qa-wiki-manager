import sqlite3
from pathlib import Path

db_path = Path(__file__).parent.parent / "data" / "qa_wiki.db"
conn = sqlite3.connect(str(db_path))
c = conn.cursor()

print('=== certifications table ===')
c.execute('SELECT sql FROM sqlite_master WHERE type="table" AND name="certifications"')
print(c.fetchone()[0])

print()
print('=== gti_certifications table ===')
c.execute('SELECT sql FROM sqlite_master WHERE type="table" AND name="gti_certifications"')
print(c.fetchone()[0])

print()
print('=== Foreign key list ===')
c.execute('PRAGMA foreign_key_list(certifications)')
for row in c.fetchall():
    print(f'certifications: {row}')

c.execute('PRAGMA foreign_key_list(gti_certifications)')
for row in c.fetchall():
    print(f'gti_certifications: {row}')

conn.close()