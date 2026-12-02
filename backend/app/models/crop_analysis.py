
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Date,
    ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.session import Base


class CropAnalysis(Base):

    __tablename__ = "crop_analyses"

    id = Column(Integer, primary_key=True, index=True)

    image_name = Column(String(255), nullable=False)

    image_path = Column(String(500), nullable=True)

    farmer_id = Column(
        Integer,
        ForeignKey("farmers.id"),
        nullable=True,
        index=True
    )

    field_id = Column(
        Integer,
        ForeignKey("fields.id"),
        nullable=True,
        index=True
    )

    farmer = relationship("Farmer")
    field = relationship("Field")

    crop_type = Column(String(100), nullable=True)

    farmer_name = Column(String(150), nullable=True)

    field_name = Column(String(150), nullable=True)

    location = Column(String(200), nullable=True)

    field_area_acres = Column(Float, nullable=True)

    sowing_date = Column(Date, nullable=True)

    soil_type = Column(String(100), nullable=True)

    irrigation_method = Column(String(100), nullable=True)

    # Manual crop observation details
    growth_stage = Column(String(100), nullable=True)

    crop_health = Column(String(100), nullable=True)

    plant_density = Column(String(100), nullable=True)

    # Image features extracted using OpenCV
    brightness = Column(Float, nullable=True)

    green_coverage_percent = Column(Float, nullable=True)

    mean_red = Column(Float, nullable=True)

    mean_green = Column(Float, nullable=True)

    mean_blue = Column(Float, nullable=True)

    # Machine learning results
    ml_model = Column(String(100), nullable=True)

    anomaly_prediction = Column(String(100), nullable=True)

    prediction_code = Column(Integer, nullable=True)

    anomaly_score = Column(Float, nullable=True)

    # Prediction availability
    yield_prediction_status = Column(
        String(255),
        nullable=True
    )

    disease_detection_status = Column(
        String(255),
        nullable=True
    )

    # Record creation timestamp
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=True
    )
