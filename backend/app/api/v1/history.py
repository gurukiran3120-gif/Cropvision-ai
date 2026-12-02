
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.models.crop_analysis import CropAnalysis


router = APIRouter()


# --------------------------------------------------
# SERIALIZE INSPECTION RECORD
# --------------------------------------------------

def serialize_analysis(record):

    farmer = record.farmer
    field = record.field

    return {
        "id": record.id,

        # Image information
        "image_name": record.image_name,
        "image_path": record.image_path,
        "image_url": (
            f"/uploads/crop_images/{record.image_path}"
            if record.image_path else None
        ),

        # Relationship IDs
        "farmer_id": record.farmer_id,
        "field_id": record.field_id,

        # Farmer details
        "farmer_name": (
            farmer.name if farmer else record.farmer_name
        ),
        "farmer_phone": (
            farmer.phone if farmer else None
        ),
        "farmer_district": (
            farmer.district if farmer else None
        ),

        # Field details
        "field_name": (
            field.name if field else record.field_name
        ),
        "location": (
            field.location if field else record.location
        ),
        "field_area_acres": (
            field.area_acres
            if field else record.field_area_acres
        ),

        # Crop information
        "crop_type": (
            field.crop_type if field else record.crop_type
        ),

        "sowing_date": (
            record.sowing_date.isoformat()
            if record.sowing_date else None
        ),

        "soil_type": (
            field.soil_type if field else record.soil_type
        ),

        "irrigation_method": (
            field.irrigation_method
            if field else record.irrigation_method
        ),

        # Visual measurements
        "brightness": record.brightness,
        "green_coverage_percent": record.green_coverage_percent,
        "mean_red": record.mean_red,
        "mean_green": record.mean_green,
        "mean_blue": record.mean_blue,

        # ML results
        "ml_model": record.ml_model,
        "anomaly_prediction": record.anomaly_prediction,
        "prediction_code": record.prediction_code,
        "anomaly_score": record.anomaly_score,

        # Prediction availability
        "yield_prediction_status": record.yield_prediction_status,
        "disease_detection_status": record.disease_detection_status,

        # Timestamp
        "created_at": (
            record.created_at.isoformat()
            if record.created_at else None
        )
    }


# --------------------------------------------------
# GET ALL INSPECTION HISTORY
# --------------------------------------------------

@router.get("/")
def get_analysis_history(

    skip: int = Query(0, ge=0),

    limit: int = Query(20, ge=1, le=100),

    farmer_id: int | None = Query(None, gt=0),

    field_id: int | None = Query(None, gt=0),

    crop_type: str | None = Query(None),

    db: Session = Depends(get_db)
):

    query = db.query(CropAnalysis).options(
        joinedload(CropAnalysis.farmer),
        joinedload(CropAnalysis.field)
    )

    # Filter by farmer
    if farmer_id is not None:
        query = query.filter(
            CropAnalysis.farmer_id == farmer_id
        )

    # Filter by field
    if field_id is not None:
        query = query.filter(
            CropAnalysis.field_id == field_id
        )

    # Filter by crop
    if crop_type:
        query = query.filter(
            CropAnalysis.crop_type.ilike(
                f"%{crop_type.strip()}%"
            )
        )

    total_records = query.count()

    records = (
        query
        .order_by(CropAnalysis.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    analyses = [
        serialize_analysis(record)
        for record in records
    ]

    return {
        "status": "success",
        "total_records": total_records,
        "returned_records": len(analyses),
        "skip": skip,
        "limit": limit,
        "analyses": analyses
    }


# --------------------------------------------------
# GET INSPECTION DETAILS BY ID
# --------------------------------------------------

@router.get("/{analysis_id}")
def get_analysis_details(

    analysis_id: int,

    db: Session = Depends(get_db)
):

    record = (
        db.query(CropAnalysis)
        .options(
            joinedload(CropAnalysis.farmer),
            joinedload(CropAnalysis.field)
        )
        .filter(CropAnalysis.id == analysis_id)
        .first()
    )

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Analysis record not found."
        )

    return {
        "status": "success",
        "analysis": serialize_analysis(record)
    }
