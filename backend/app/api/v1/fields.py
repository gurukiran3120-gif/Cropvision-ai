
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.field import Field as FieldModel
from app.models.farmer import Farmer
from app.schemas.field import FieldCreate, FieldUpdate, FieldResponse

router = APIRouter()


# CREATE FIELD
@router.post(
    "/",
    response_model=FieldResponse,
    status_code=status.HTTP_201_CREATED
)
def create_field(
    field_data: FieldCreate,
    db: Session = Depends(get_db)
):
    farmer = db.query(Farmer).filter(
        Farmer.id == field_data.farmer_id
    ).first()

    if not farmer:
        raise HTTPException(
            status_code=404,
            detail="Farmer not found. Register the farmer first."
        )

    if farmer.status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Cannot add a field to an inactive farmer."
        )

    field_record = FieldModel(
        farmer_id=field_data.farmer_id,
        name=field_data.name.strip(),
        crop_type=field_data.crop_type.strip(),
        area_acres=field_data.area_acres,
        location=field_data.location.strip(),
        soil_type=field_data.soil_type.strip() if field_data.soil_type else None,
        irrigation_method=(
            field_data.irrigation_method.strip()
            if field_data.irrigation_method else None
        )
    )

    db.add(field_record)
    db.commit()
    db.refresh(field_record)

    return field_record


# GET ALL FIELDS WITH OPTIONAL SEARCH/FILTER
@router.get("/", response_model=List[FieldResponse])
def get_fields(
    search: Optional[str] = Query(None, min_length=1),
    farmer_id: Optional[int] = Query(None, gt=0),
    db: Session = Depends(get_db)
):
    query = db.query(FieldModel)

    if farmer_id is not None:
        query = query.filter(FieldModel.farmer_id == farmer_id)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (FieldModel.name.ilike(term))
            | (FieldModel.crop_type.ilike(term))
            | (FieldModel.location.ilike(term))
        )

    return query.order_by(FieldModel.id.desc()).all()


# GET FIELD BY ID
@router.get("/{field_id}", response_model=FieldResponse)
def get_field(
    field_id: int,
    db: Session = Depends(get_db)
):
    field_record = db.query(FieldModel).filter(
        FieldModel.id == field_id
    ).first()

    if not field_record:
        raise HTTPException(
            status_code=404,
            detail="Field not found."
        )

    return field_record


# UPDATE FIELD
@router.put("/{field_id}", response_model=FieldResponse)
def update_field(
    field_id: int,
    field_data: FieldUpdate,
    db: Session = Depends(get_db)
):
    field_record = db.query(FieldModel).filter(
        FieldModel.id == field_id
    ).first()

    if not field_record:
        raise HTTPException(
            status_code=404,
            detail="Field not found."
        )

    update_data = field_data.model_dump(exclude_unset=True)

    if "farmer_id" in update_data:
        farmer = db.query(Farmer).filter(
            Farmer.id == update_data["farmer_id"]
        ).first()

        if not farmer:
            raise HTTPException(
                status_code=404,
                detail="Target farmer not found."
            )

        if farmer.status != "Active":
            raise HTTPException(
                status_code=400,
                detail="Cannot assign a field to an inactive farmer."
            )

    for key in ("name", "crop_type", "location", "soil_type", "irrigation_method"):
        if key in update_data and update_data[key] is not None:
            update_data[key] = update_data[key].strip()

    for key, value in update_data.items():
        setattr(field_record, key, value)

    db.commit()
    db.refresh(field_record)

    return field_record


# DELETE FIELD
@router.delete("/{field_id}")
def delete_field(
    field_id: int,
    db: Session = Depends(get_db)
):
    field_record = db.query(FieldModel).filter(
        FieldModel.id == field_id
    ).first()

    if not field_record:
        raise HTTPException(
            status_code=404,
            detail="Field not found."
        )

    db.delete(field_record)
    db.commit()

    return {
        "status": "success",
        "message": "Field deleted successfully."
    }
