
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Database
from app.db.session import Base, engine

# Models - import before create_all
from app.models.crop_analysis import CropAnalysis
from app.models.farmer import Farmer
from app.models.field import Field

# API routers
from app.api.v1.images import router as image_router
from app.api.v1.history import router as history_router
from app.api.v1.yield_prediction import router as yield_router
from app.api.v1.farmers import router as farmer_router
from app.api.v1.fields import router as field_router


# --------------------------------------------------
# APPLICATION CONFIGURATION
# --------------------------------------------------

app = FastAPI(
    title="CropVision AI API",
    description="AI-Based Crop Yield Estimation Using Field Photographs",
    version="1.0.0"
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

allowed_origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:5177",
    "http://localhost:5178",
    "http://localhost:5179",
    "http://localhost:5186",

    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",
    "http://127.0.0.1:5176",
    "http://127.0.0.1:5177",
    "http://127.0.0.1:5178",
    "http://127.0.0.1:5179",
    "http://127.0.0.1:5186",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# STATIC IMAGE DIRECTORY
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[1]

UPLOAD_DIR = BASE_DIR / "uploads" / "crop_images"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads/crop_images",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="crop_images"
)


# --------------------------------------------------
# API ROUTER REGISTRATION
# --------------------------------------------------

API_PREFIX = "/api/v1"

app.include_router(
    image_router,
    prefix=f"{API_PREFIX}/images",
    tags=["Images"]
)

app.include_router(
    history_router,
    prefix=f"{API_PREFIX}/history",
    tags=["History"]
)

app.include_router(
    yield_router,
    prefix=f"{API_PREFIX}/yield",
    tags=["Yield Prediction"]
)

app.include_router(
    farmer_router,
    prefix=f"{API_PREFIX}/farmers",
    tags=["Farmers"]
)

app.include_router(
    field_router,
    prefix=f"{API_PREFIX}/fields",
    tags=["Fields"]
)


# --------------------------------------------------
# HOME ENDPOINT
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "status": "success",
        "message": "Welcome to CropVision AI API",
        "version": "1.0.0",
        "documentation": "/docs"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CropVision AI",
        "database": "connected"
    }
