
from app.db.session import Base, engine
from app.models.crop_analysis import CropAnalysis

def initialize_database():
    print("Connecting to CropVision database...")

    # Create all registered database tables
    Base.metadata.create_all(bind=engine)

    print("Database initialized successfully!")
    print("Table created: crop_analyses")


if __name__ == "__main__":
    initialize_database()
