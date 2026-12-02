
from io import BytesIO

from PIL import Image
from fastapi.testclient import TestClient

from app.main import app
from app.db.session import SessionLocal
from app.models.crop_analysis import CropAnalysis
import app.api.v1.images as images_module


client = TestClient(app)


def create_test_image():
    image = Image.new(
        "RGB",
        (256, 256),
        color=(60, 150, 70)
    )

    buffer = BytesIO()
    image.save(buffer, format="JPEG")
    buffer.seek(0)

    return buffer


def test_inspection_database_and_email(monkeypatch):

    email_calls = []

    def fake_send_inspection_email(**kwargs):
        email_calls.append(kwargs)

    # Prevent real email delivery during testing.
    monkeypatch.setattr(
        images_module,
        "send_inspection_email",
        fake_send_inspection_email
    )

    image_buffer = create_test_image()

    response = client.post(
        "/api/v1/images/detect-outliers",
        files={
            "file": (
                "inspection_test.jpg",
                image_buffer,
                "image/jpeg"
            )
        },
        data={
            "crop_type": "Wheat",
            "farmer_name": "Test Farmer",
            "field_name": "Test Field",
            "location": "Bangalore",
            "field_area_acres": "2.5",
            "soil_type": "Red Soil",
            "irrigation_method": "Drip",
            "growth_stage": "Vegetative",
            "crop_health": "Good",
            "plant_density": "Normal"
        }
    )

    assert response.status_code == 200, response.text

    data = response.json()

    assert data["status"] == "success"
    assert data["database_status"] == "saved"
    assert data["email_notification"]["status"] == "queued"

    analysis_id = data["analysis_id"]
    image_name = data["image_name"]

    db = SessionLocal()

    try:
        inspection = (
            db.query(CropAnalysis)
            .filter(CropAnalysis.id == analysis_id)
            .first()
        )

        assert inspection is not None
        assert inspection.image_name == image_name
        assert inspection.farmer_name == "Test Farmer"
        assert inspection.field_name == "Test Field"
        assert inspection.crop_type == "Wheat"
        assert inspection.field_area_acres == 2.5
        assert inspection.anomaly_prediction is not None

        print("\nDatabase inspection record verified.")

        assert len(email_calls) == 1
        assert email_calls[0]["analysis_id"] == analysis_id

        print("\nEmail notification scheduling verified.")

    finally:
        if 'inspection' in locals() and inspection is not None:
            db.delete(inspection)
            db.commit()

        db.close()

        image_path = images_module.UPLOAD_DIR / image_name
        image_path.unlink(missing_ok=True)

    print("\nInspection integration test passed.")
