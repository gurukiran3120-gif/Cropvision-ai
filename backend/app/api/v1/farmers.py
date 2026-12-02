
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.session import get_db
from app.models.farmer import Farmer
from app.models.field import Field
from app.schemas.farmer import (
    FarmerCreate,
    FarmerUpdate,
    FarmerResponse,
)

# IMPORTANT: This router is imported by main.py
router = APIRouter()


# CREATE FARMER
@router.post(
    "/",
    response_model=FarmerResponse,
    status_code=status.HTTP_201_CREATED
)
def create_farmer(
    farmer_data: FarmerCreate,
    db: Session = Depends(get_db)
):
    phone = farmer_data.phone.strip()

    existing = db.query(Farmer).filter(
        Farmer.phone == phone
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Phone number already registered."
        )

    farmer = Farmer(
        name=farmer_data.name.strip(),
        phone=phone,
        district=farmer_data.district.strip(),
        status="Active"
    )

    db.add(farmer)

    try:
        db.commit()
        db.refresh(farmer)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Phone number already exists."
        )

    return farmer


# GET ALL FARMERS
@router.get("/", response_model=List[FarmerResponse])
def get_farmers(
    search: Optional[str] = Query(None, min_length=1),
    db: Session = Depends(get_db)
):
    query = db.query(Farmer)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Farmer.name.ilike(term))
            | (Farmer.phone.ilike(term))
            | (Farmer.district.ilike(term))
        )

    return query.order_by(Farmer.id.desc()).all()


# GET FARMER BY ID
@router.get("/{farmer_id}", response_model=FarmerResponse)
def get_farmer(
    farmer_id: int,
    db: Session = Depends(get_db)
):
    farmer = db.query(Farmer).filter(
        Farmer.id == farmer_id
    ).first()

    if not farmer:
        raise HTTPException(
            status_code=404,
            detail="Farmer not found."
        )

    return farmer


# UPDATE FARMER
@router.put("/{farmer_id}", response_model=FarmerResponse)
def update_farmer(
    farmer_id: int,
    farmer_data: FarmerUpdate,
    db: Session = Depends(get_db)
):
    farmer = db.query(Farmer).filter(
        Farmer.id == farmer_id
    ).first()

    if not farmer:
        raise HTTPException(
            status_code=404,
            detail="Farmer not found."
        )

    data = farmer_data.model_dump(exclude_unset=True)

    if data.get("status") not in (None, "Active", "Inactive"):
        raise HTTPException(
            status_code=400,
            detail="Status must be Active or Inactive."
        )

    if data.get("phone") is not None:
        data["phone"] = data["phone"].strip()

        duplicate = db.query(Farmer).filter(
            Farmer.phone == data["phone"],
            Farmer.id != farmer_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Phone number already exists."
            )

    for key in ("name", "district"):
        if data.get(key) is not None:
            data[key] = data[key].strip()

    for key, value in data.items():
        setattr(farmer, key, value)

    try:
        db.commit()
        db.refresh(farmer)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update farmer."
        )

    return farmer


# DELETE FARMER
@router.delete("/{farmer_id}")
def delete_farmer(
    farmer_id: int,
    db: Session = Depends(get_db)
):
    farmer = db.query(Farmer).filter(
        Farmer.id == farmer_id
    ).first()

    if not farmer:
        raise HTTPException(
            status_code=404,
            detail="Farmer not found."
        )

    linked_fields = db.query(Field).filter(
        Field.farmer_id == farmer_id
    ).count()

    if linked_fields > 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete farmer while fields are associated."
        )

    db.delete(farmer)
    db.commit()

    return {
        "status": "success",
        "message": "Farmer deleted successfully."
    }
