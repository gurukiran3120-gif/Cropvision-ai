from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.db.session import Base


class Field(Base):
    __tablename__ = "fields"

    id = Column(Integer, primary_key=True, index=True)

    farmer_id = Column(
        Integer,
        ForeignKey("farmers.id"),
        nullable=False,
        index=True
    )

    name = Column(String(150), nullable=False)
    crop_type = Column(String(100), nullable=False)
    area_acres = Column(Float, nullable=False)

    location = Column(String(200), nullable=False)
    soil_type = Column(String(100), nullable=True)
    irrigation_method = Column(String(100), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )