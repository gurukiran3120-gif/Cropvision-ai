import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "cropvision.db"

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

try:
    cursor.execute("PRAGMA table_info(crop_analyses)")
    columns = [column[1] for column in cursor.fetchall()]

    if "farmer_id" not in columns:
        cursor.execute(
            "ALTER TABLE crop_analyses ADD COLUMN farmer_id INTEGER"
        )
        print("Added farmer_id column")

    if "field_id" not in columns:
        cursor.execute(
            "ALTER TABLE crop_analyses ADD COLUMN field_id INTEGER"
        )
        print("Added field_id column")

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS ix_crop_analyses_farmer_id
        ON crop_analyses (farmer_id)
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS ix_crop_analyses_field_id
        ON crop_analyses (field_id)
    """)

    conn.commit()
    print("Migration completed successfully!")

except Exception as error:
    conn.rollback()
    print("Migration failed:", error)

finally:
    conn.close()