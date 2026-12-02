
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api.v1.images import router as image_router

app = FastAPI(
    title="PRJ_99 - Agricultural Intelligence Platform",
    description="AI-Based Crop Yield Estimation Using Field Photographs",
    version="1.0.0"
)

# Image storage directory
UPLOAD_DIR = Path("uploads/crop_images")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Register image upload API
app.include_router(
    image_router,
    prefix="/api/v1/images",
    tags=["Image Upload"]
)

# Serve uploaded images
app.mount(
    "/uploads/crop_images",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploaded_images"
)


@app.get("/")
def home():
    return {
        "project": "PRJ_99",
        "message": "Agricultural Intelligence Platform API is running!",
        "status": "success"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "PRJ_99"
    }
