
from typing import Optional

from pydantic import BaseModel, Field as PydanticField, ConfigDict


class FieldCreate(BaseModel):
    farmer_id: int = PydanticField(gt=0)
    name: str = PydanticField(min_length=2, max_length=150)
    crop_type: str = PydanticField(min_length=2, max_length=100)
    area_acres: float = PydanticField(gt=0)

    location: str = PydanticField(min_length=2, max_length=200)
    soil_type: Optional[str] = None
    irrigation_method: Optional[str] = None


class FieldUpdate(BaseModel):
    farmer_id: Optional[int] = PydanticField(default=None, gt=0)
    name: Optional[str] = PydanticField(default=None, min_length=2, max_length=150)
    crop_type: Optional[str] = PydanticField(default=None, min_length=2, max_length=100)
    area_acres: Optional[float] = PydanticField(default=None, gt=0)
    location: Optional[str] = PydanticField(default=None, min_length=2, max_length=200)
    soil_type: Optional[str] = None
    irrigation_method: Optional[str] = None


class FieldResponse(BaseModel):
    id: int
    farmer_id: int
    name: str
    crop_type: str
    area_acres: float
    location: str
    soil_type: Optional[str] = None
    irrigation_method: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
