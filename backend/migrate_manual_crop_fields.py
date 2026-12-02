
from sqlalchemy import inspect, text

from app.db.session import engine


NEW_COLUMNS = {
    "growth_stage": "VARCHAR(100)",
    "crop_health": "VARCHAR(100)",
    "plant_density": "VARCHAR(100)"
}


def migrate():

    inspector = inspect(engine)

    if "crop_analyses" not in inspector.get_table_names():
        raise RuntimeError(
            "crop_analyses table does not exist."
        )

    existing_columns = {
        column["name"]
        for column in inspector.get_columns("crop_analyses")
    }

    with engine.begin() as connection:

        for column_name, column_type in NEW_COLUMNS.items():

            if column_name not in existing_columns:

                connection.execute(
                    text(
                        f"ALTER TABLE crop_analyses "
                        f"ADD COLUMN {column_name} {column_type}"
                    )
                )

                print(f"Added column: {column_name}")

            else:

                print(f"Already exists: {column_name}")

    print("\nMigration completed successfully.")


if __name__ == "__main__":
    migrate()
