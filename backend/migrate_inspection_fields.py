
from sqlalchemy import inspect, text

from app.db.session import engine


def migrate_inspection_fields():
    table_name = "crop_analyses"

    inspector = inspect(engine)

    if table_name not in inspector.get_table_names():
        raise RuntimeError(
            "crop_analyses table not found. Initialize the database first."
        )

    existing_columns = {
        column["name"]
        for column in inspector.get_columns(table_name)
    }

    new_columns = {
        "sowing_date": "DATE",
        "soil_type": "VARCHAR(100)",
        "irrigation_method": "VARCHAR(100)"
    }

    with engine.begin() as connection:
        for column_name, column_type in new_columns.items():

            if column_name not in existing_columns:
                connection.execute(
                    text(
                        f"ALTER TABLE {table_name} "
                        f"ADD COLUMN {column_name} {column_type}"
                    )
                )
                print(f"Added column: {column_name}")

            else:
                print(f"Already exists: {column_name}")

    print("Inspection fields migration completed successfully.")


if __name__ == "__main__":
    migrate_inspection_fields()
