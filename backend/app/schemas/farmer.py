
from pydantic import BaseModel, Field
from typing import Optional


class FarmerCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    phone: str = Field(..., min_length=10, max_length=20)
    district: str = Field(..., min_length=2, max_length=150)


class FarmerUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, min_length=10, max_length=20)
    district: Optional[str] = Field(None, min_length=2, max_length=150)
    status: Optional[str] = None


class FarmerResponse(BaseModel):
    id: int
    name: str
    phone: str
    district: str
    status: str

    class Config:
        from_attributes = True
