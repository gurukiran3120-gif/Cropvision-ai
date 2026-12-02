
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "cropvision.db"

columns = {
    "growth_stage": "VARCHAR(100)",
    "crop_health": "VARCHAR(100)",
    "plant_density": "VARCHAR(50)",
}

connection = sqlite3.connect(DATABASE_PATH)
cursor = connection.cursor()

try:
    existing_columns = {
        row[1]
        for row in cursor.execute(
            "PRAGMA table_info(crop_analyses)"
        ).fetchall()
    }

    for column_name, column_type in columns.items():
        if column_name not in existing_columns:
            cursor.execute(
                f"ALTER TABLE crop_analyses "
                f"ADD COLUMN {column_name} {column_type}"
            )
            print(f"Added column: {column_name}")
        else:
            print(f"Already exists: {column_name}")

    connection.commit()
    print("Migration completed successfully.")

except Exception:
    connection.rollback()
    raise

finally:
    connection.close()
