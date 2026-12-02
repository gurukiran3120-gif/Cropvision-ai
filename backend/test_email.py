
from app.services.email_service import send_inspection_email

print("Testing CropVision Gmail SMTP...")

result = send_inspection_email(
    analysis_id=999,
    farmer_name="Test Farmer",
    field_name="Test Field",
    location="Bangalore",
    crop_type="Wheat",
    anomaly_status="normal_visual_pattern",
    anomaly_score=0.03572,
)

if result:
    print("SUCCESS: Test email sent!")
    print("Check yashwanthjs07@gmail.com")
else:
    print("FAILED: Email could not be sent.")
    print("Check your .env configuration and terminal logs.")
