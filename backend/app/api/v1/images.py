
import uuid
import logging
from datetime import date
from io import BytesIO
from pathlib import Path
from functools import lru_cache

import cv2
import joblib
import numpy as np

from PIL import Image, UnidentifiedImageError

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException,
    Form,
    Depends,
    BackgroundTasks,
)

from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.crop_analysis import CropAnalysis
from app.services.email_service import send_inspection_email


router = APIRouter()
logger = logging.getLogger(__name__)


# ==================================================
# CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[3]

UPLOAD_DIR = BASE_DIR / "uploads" / "crop_images"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = BASE_DIR / "ml_models" / "wheat_outlier_pipeline.joblib"

MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
}


# ==================================================
# IMAGE VALIDATION
# ==================================================

def validate_image(contents: bytes):

    try:
        image = Image.open(BytesIO(contents))
        image.verify()

        image = Image.open(BytesIO(contents))

        if image.format not in ALLOWED_FORMATS:
            raise HTTPException(
                status_code=400,
                detail="Only JPEG and PNG images are supported.",
            )

        return {
            "width": image.width,
            "height": image.height,
            "format": image.format,
        }

    except HTTPException:
        raise

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        )


# ==================================================
# IMAGE FEATURE EXTRACTION USING OPENCV
# ==================================================

def extract_image_features(contents: bytes):

    image_array = np.frombuffer(contents, np.uint8)

    image = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR,
    )

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Unable to process the uploaded image.",
        )

    height, width = image.shape[:2]

    rgb_image = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2RGB,
    )

    hsv_image = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2HSV,
    )

    gray_image = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2GRAY,
    )

    total_pixels = height * width

    brightness = float(np.mean(gray_image))

    mean_red = float(np.mean(rgb_image[:, :, 0]))
    mean_green = float(np.mean(rgb_image[:, :, 1]))
    mean_blue = float(np.mean(rgb_image[:, :, 2]))

    green_mask = cv2.inRange(
        hsv_image,
        np.array([35, 30, 30]),
        np.array([85, 255, 255]),
    )

    yellow_mask = cv2.inRange(
        hsv_image,
        np.array([15, 30, 30]),
        np.array([35, 255, 255]),
    )

    brown_mask = cv2.inRange(
        hsv_image,
        np.array([5, 30, 20]),
        np.array([25, 255, 180]),
    )

    green_coverage = (
        np.count_nonzero(green_mask) / total_pixels
    ) * 100

    yellow_coverage = (
        np.count_nonzero(yellow_mask) / total_pixels
    ) * 100

    brown_coverage = (
        np.count_nonzero(brown_mask) / total_pixels
    ) * 100

    return {
        "image_dimensions": {
            "width": width,
            "height": height,
        },
        "visual_features": {
            "brightness": round(brightness, 2),
            "green_coverage_percent": round(
                float(green_coverage), 2
            ),
            "yellow_coverage_percent": round(
                float(yellow_coverage), 2
            ),
            "brown_coverage_percent": round(
                float(brown_coverage), 2
            ),
            "mean_red": round(mean_red, 2),
            "mean_green": round(mean_green, 2),
            "mean_blue": round(mean_blue, 2),
        },
    }


# ==================================================
# LOAD TRAINED ISOLATION FOREST MODEL
# ==================================================

@lru_cache(maxsize=1)
def load_outlier_model():

    if not MODEL_PATH.exists():
        return None

    try:
        return joblib.load(MODEL_PATH)

    except Exception:
        logger.exception("Unable to load anomaly detection model.")
        return None


# ==================================================
# VISUAL ANOMALY DETECTION
# ==================================================

def detect_visual_anomaly(features, crop_type):

    if crop_type.strip().lower() != "wheat":
        return {
            "status": "unavailable",
            "message": (
                "The current anomaly detection model "
                "supports wheat images only."
            ),
            "prediction_code": None,
            "anomaly_score": None,
        }

    model = load_outlier_model()

    if model is None:
        return {
            "status": "unavailable",
            "message": "Trained anomaly detection model not found.",
            "prediction_code": None,
            "anomaly_score": None,
        }

    feature_values = np.array(
        [[
            features["brightness"],
            features["green_coverage_percent"],
            features["mean_red"],
            features["mean_green"],
            features["mean_blue"],
        ]],
        dtype=np.float64,
    )

    try:
        prediction = int(model.predict(feature_values)[0])

        anomaly_score = float(
            model.decision_function(feature_values)[0]
        )

    except Exception as error:
        logger.exception("Anomaly prediction failed.")

        return {
            "status": "unavailable",
            "message": f"Model prediction failed: {str(error)}",
            "prediction_code": None,
            "anomaly_score": None,
        }

    return {
        "status": (
            "unusual_visual_pattern"
            if prediction == -1
            else "normal_visual_pattern"
        ),
        "message": (
            "Unusual visual pattern detected."
            if prediction == -1
            else "Normal visual pattern detected."
        ),
        "prediction_code": prediction,
        "anomaly_score": round(anomaly_score, 5),
    }


# ==================================================
# SAVE IMAGE
# ==================================================

def save_image(contents: bytes, image_format: str):

    extension = ALLOWED_FORMATS[image_format]

    filename = f"{uuid.uuid4().hex}{extension}"

    image_path = UPLOAD_DIR / filename

    image_path.write_bytes(contents)

    return filename, image_path


# ==================================================
# COMMON IMAGE PROCESSING
# ==================================================

async def process_uploaded_image(file: UploadFile):

    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty.",
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB.",
        )

    image_info = validate_image(contents)

    extracted = extract_image_features(contents)

    return contents, image_info, extracted


# ==================================================
# API 1: IMAGE UPLOAD
# POST /api/v1/images/upload
# ==================================================

@router.post("/upload")
async def upload_image(
    file: UploadFile = File(...),
):

    contents, image_info, extracted = (
        await process_uploaded_image(file)
    )

    filename, image_path = save_image(
        contents,
        image_info["format"],
    )

    return {
        "status": "success",
        "message": "Image uploaded successfully.",
        "image_name": filename,
        "image_url": f"/uploads/crop_images/{filename}",
        "image_dimensions": extracted["image_dimensions"],
        "visual_features": extracted["visual_features"],
    }


# ==================================================
# API 2: IMAGE ANALYSIS
# POST /api/v1/images/analyze
# ==================================================

@router.post("/analyze")
async def analyze_image(
    file: UploadFile = File(...),
):

    contents, image_info, extracted = (
        await process_uploaded_image(file)
    )

    features = extracted["visual_features"]

    return {
        "status": "success",
        "message": "Image analysis completed.",
        "image_name": file.filename,
        "image_dimensions": extracted["image_dimensions"],
        "visual_features": features,
        "visual_analysis": {
            "green_coverage": features["green_coverage_percent"],
            "yellow_coverage": features["yellow_coverage_percent"],
            "brown_coverage": features["brown_coverage_percent"],
        },
        "note": (
            "Colour measurements are visual indicators, "
            "not confirmed crop health or disease diagnoses."
        ),
    }


# ==================================================
# API 3: DETECT OUTLIERS, SAVE INSPECTION AND SEND EMAIL
# POST /api/v1/images/detect-outliers
# ==================================================

@router.post("/detect-outliers")
async def detect_outliers(

    background_tasks: BackgroundTasks,

    file: UploadFile = File(...),

    crop_type: str = Form("Wheat"),

    farmer_name: str = Form(""),

    field_name: str = Form(""),

    location: str = Form(""),

    field_area_acres: float = Form(0),

    sowing_date: date | None = Form(None),

    soil_type: str = Form(""),

    irrigation_method: str = Form(""),

    growth_stage: str = Form(""),

    crop_health: str = Form(""),

    plant_density: str = Form(""),

    db: Session = Depends(get_db),

):

    if field_area_acres < 0:
        raise HTTPException(
            status_code=400,
            detail="Field area cannot be negative.",
        )

    contents, image_info, extracted = (
        await process_uploaded_image(file)
    )

    features = extracted["visual_features"]

    ml_result = detect_visual_anomaly(
        features,
        crop_type,
    )

    filename, image_path = save_image(
        contents,
        image_info["format"],
    )

    prediction_code = ml_result["prediction_code"]

    anomaly_score = ml_result["anomaly_score"]

    anomaly_prediction = ml_result["status"]

    try:

        inspection = CropAnalysis(

            image_name=filename,

            image_path=str(
                Path("uploads") / "crop_images" / filename
            ),

            farmer_name=farmer_name.strip() or None,

            field_name=field_name.strip() or None,

            location=location.strip() or None,

            field_area_acres=field_area_acres,

            crop_type=crop_type.strip() or "Wheat",

            sowing_date=sowing_date,

            soil_type=soil_type.strip() or None,

            irrigation_method=irrigation_method.strip() or None,

            growth_stage=growth_stage.strip() or None,

            crop_health=crop_health.strip() or None,

            plant_density=plant_density.strip() or None,

            brightness=features["brightness"],

            green_coverage_percent=(
                features["green_coverage_percent"]
            ),

            mean_red=features["mean_red"],

            mean_green=features["mean_green"],

            mean_blue=features["mean_blue"],

            ml_model=(
                "IsolationForest"
                if prediction_code is not None
                else None
            ),

            anomaly_prediction=anomaly_prediction,

            prediction_code=prediction_code,

            anomaly_score=anomaly_score,

            yield_prediction_status=(
                "Unavailable: no field-level yield model"
            ),

            disease_detection_status=(
                "Unavailable: disease detection not implemented"
            ),

        )

        db.add(inspection)

        db.commit()

        db.refresh(inspection)

    except Exception as error:

        db.rollback()

        image_path.unlink(missing_ok=True)

        logger.exception("Unable to save crop inspection.")

        raise HTTPException(
            status_code=500,
            detail=f"Unable to save inspection: {str(error)}",
        )

    # ==================================================
    # EMAIL NOTIFICATION
    # Schedule only after successful database commit.
    # Email failure will not affect the saved inspection.
    # ==================================================

    background_tasks.add_task(
        send_inspection_email,
        analysis_id=inspection.id,
        farmer_name=inspection.farmer_name or "",
        field_name=inspection.field_name or "",
        location=inspection.location or "",
        crop_type=inspection.crop_type or "",
        anomaly_status=inspection.anomaly_prediction or "unavailable",
        anomaly_score=inspection.anomaly_score,
    )

    return {

        "status": "success",

        "message": "Crop inspection completed and saved.",

        "analysis_id": inspection.id,

        "image_name": filename,

        "image_url": f"/uploads/crop_images/{filename}",

        "database_status": "saved",

        "email_notification": {
            "status": "queued",
            "message": (
                "Email notification has been scheduled "
                "in the background."
            ),
        },

        "image_dimensions": extracted["image_dimensions"],

        "visual_features": features,

        "visual_analysis": {
            "green_coverage": features["green_coverage_percent"],
            "yellow_coverage": features["yellow_coverage_percent"],
            "brown_coverage": features["brown_coverage_percent"],
        },

        "ml_analysis": ml_result,

        "saved_inspection_details": {

            "farmer_name": farmer_name,

            "field_name": field_name,

            "location": location,

            "field_area_acres": field_area_acres,

            "crop_type": crop_type,

            "sowing_date": (
                sowing_date.isoformat()
                if sowing_date else None
            ),

            "soil_type": soil_type,

            "irrigation_method": irrigation_method,

            "growth_stage": growth_stage,

            "crop_health": crop_health,

            "plant_density": plant_density,

        },

        "yield_prediction_status": (
            "Unavailable: no field-level yield model"
        ),

        "disease_detection_status": (
            "Unavailable: disease detection not implemented"
        ),

    }
