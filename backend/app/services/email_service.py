
import os
import ssl
import smtplib
import logging

from pathlib import Path
from datetime import datetime
from dotenv import load_dotenv
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / ".env", override=True)

logger = logging.getLogger(__name__)

EMAIL_ENABLED = os.getenv("EMAIL_ENABLED", "false").lower() == "true"

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))

SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")

EMAIL_FROM = os.getenv("EMAIL_FROM", SMTP_USERNAME)
ALERT_RECIPIENT = os.getenv("ALERT_RECIPIENT", "")


# --------------------------------------------------
# EMAIL HTML TEMPLATE
# --------------------------------------------------

def create_email_html(
    analysis_id,
    farmer_name,
    field_name,
    location,
    crop_type,
    anomaly_status,
    anomaly_score
):
    status = str(anomaly_status or "unavailable").lower()

    if status in ("anomaly", "unusual", "unusual_visual_pattern"):
        status_title = "Unusual Visual Pattern Detected"
        status_color = "#dc2626"
        status_message = (
            "An unusual visual pattern was identified during "
            "the crop image inspection. Please review the result."
        )

    elif status in ("normal", "normal_visual_pattern"):
        status_title = "Normal Visual Pattern Detected"
        status_color = "#16a34a"
        status_message = (
            "The crop image inspection was completed successfully. "
            "No unusual visual pattern was detected."
        )

    else:
        status_title = "Inspection Completed"
        status_color = "#d97706"
        status_message = (
            "The crop image inspection was completed, but the "
            "visual pattern status is unavailable."
        )

    score_text = (
        f"{anomaly_score:.5f}"
        if isinstance(anomaly_score, (int, float))
        else "Not available"
    )

    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
        margin: 0;
        padding: 20px;
        background-color: #f3f4f6;
        font-family: Arial, sans-serif;
    ">

        <div style="
            max-width: 600px;
            margin: auto;
            background: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid #e5e7eb;
        ">

            <div style="
                background: #166534;
                color: white;
                padding: 24px;
                text-align: center;
            ">
                <h1 style="margin: 0;">CropVision AI</h1>
                <p style="margin-bottom: 0;">
                    Crop Inspection Notification
                </p>
            </div>

            <div style="padding: 25px;">

                <h2 style="color: {status_color};">
                    {status_title}
                </h2>

                <p style="color: #374151; line-height: 1.6;">
                    Hello {farmer_name or "Farmer"},
                </p>

                <p style="color: #374151; line-height: 1.6;">
                    {status_message}
                </p>

                <h3 style="color: #111827;">
                    Inspection Details
                </h3>

                <table style="
                    width: 100%;
                    border-collapse: collapse;
                    color: #374151;
                ">

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Analysis ID
                        </td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            #{analysis_id}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Farmer Name
                        </td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            {farmer_name or "Not provided"}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Field Name
                        </td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            {field_name or "Not provided"}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Location
                        </td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            {location or "Not provided"}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Crop Type
                        </td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            {crop_type or "Not provided"}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">
                            Visual Pattern
                        </td>
                        <td style="
                            padding: 10px;
                            border-bottom: 1px solid #eee;
                            color: {status_color};
                            font-weight: bold;
                        ">
                            {status_title}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 10px;">
                            Anomaly Score
                        </td>
                        <td style="padding: 10px;">
                            {score_text}
                        </td>
                    </tr>

                </table>

                <p style="
                    margin-top: 25px;
                    color: #6b7280;
                    font-size: 13px;
                ">
                    Inspection time: {datetime.now().strftime("%d-%m-%Y %I:%M:%S %p")}
                </p>

            </div>

            <div style="
                background: #f9fafb;
                padding: 18px;
                text-align: center;
                color: #6b7280;
                font-size: 12px;
            ">
                This is an automated notification from CropVision AI.
                <br>
                Please do not reply to this email.
            </div>

        </div>

    </body>
    </html>
    """


# --------------------------------------------------
# SEND INSPECTION EMAIL
# --------------------------------------------------

def send_inspection_email(
    analysis_id,
    farmer_name="",
    field_name="",
    location="",
    crop_type="",
    anomaly_status="unavailable",
    anomaly_score=None
):
    """
    Sends an email after a crop image inspection.

    Supports:
    - Normal visual pattern notifications
    - Unusual visual pattern notifications
    - Unavailable analysis status notifications
    """

    if not EMAIL_ENABLED:
        logger.warning("Email notifications are disabled.")
        return False

    if not SMTP_USERNAME or not SMTP_PASSWORD:
        logger.error("SMTP username or password is missing.")
        return False

    if not ALERT_RECIPIENT:
        logger.error("Email recipient is not configured.")
        return False

    try:
        status = str(anomaly_status or "unavailable").lower()

        if status in ("anomaly", "unusual", "unusual_visual_pattern"):
            subject = (
                f"CropVision AI: Unusual Pattern Detected - #{analysis_id}"
            )
        else:
            subject = (
                f"CropVision AI: Inspection Completed - #{analysis_id}"
            )

        # Create email
        email = MIMEMultipart("alternative")
        email["Subject"] = subject
        email["From"] = EMAIL_FROM
        email["To"] = ALERT_RECIPIENT

        html_content = create_email_html(
            analysis_id=analysis_id,
            farmer_name=farmer_name,
            field_name=field_name,
            location=location,
            crop_type=crop_type,
            anomaly_status=anomaly_status,
            anomaly_score=anomaly_score
        )

        plain_content = (
            f"CropVision AI inspection completed.\n"
            f"Analysis ID: {analysis_id}\n"
            f"Farmer: {farmer_name}\n"
            f"Field: {field_name}\n"
            f"Location: {location}\n"
            f"Crop: {crop_type}\n"
            f"Visual Pattern: {anomaly_status}\n"
            f"Anomaly Score: {anomaly_score}\n"
        )

        email.attach(MIMEText(plain_content, "plain"))
        email.attach(MIMEText(html_content, "html"))

        context = ssl.create_default_context()

        # ------------------------------------------
        # PORT 465: SMTP OVER SSL
        # ------------------------------------------

        if SMTP_PORT == 465:

            logger.info("Connecting to Gmail using SSL on port 465.")

            with smtplib.SMTP_SSL(
                SMTP_HOST,
                SMTP_PORT,
                context=context,
                timeout=30
            ) as server:

                server.login(SMTP_USERNAME, SMTP_PASSWORD)
                server.send_message(email)

        # ------------------------------------------
        # PORT 587: SMTP WITH STARTTLS
        # ------------------------------------------

        elif SMTP_PORT == 587:

            logger.info("Connecting to Gmail using STARTTLS on port 587.")

            with smtplib.SMTP(
                SMTP_HOST,
                SMTP_PORT,
                timeout=30
            ) as server:

                server.ehlo()
                server.starttls(context=context)
                server.ehlo()

                server.login(SMTP_USERNAME, SMTP_PASSWORD)
                server.send_message(email)

        else:
            logger.error("Unsupported SMTP port: %s", SMTP_PORT)
            return False

        logger.info(
            "Inspection email successfully sent for analysis ID %s",
            analysis_id
        )

        print(f"SUCCESS: Email sent for inspection #{analysis_id}")

        return True

    except smtplib.SMTPAuthenticationError:
        logger.exception("Gmail SMTP authentication failed.")
        print("FAILED: Gmail authentication error.")
        return False

    except smtplib.SMTPException:
        logger.exception("Gmail SMTP error.")
        print("FAILED: Gmail SMTP error.")
        return False

    except Exception:
        logger.exception("Unexpected error while sending inspection email.")
        print("FAILED: Email could not be sent.")
        return False
