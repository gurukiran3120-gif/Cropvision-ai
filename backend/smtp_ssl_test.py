
import os
import smtplib
import ssl
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=True)

username = os.getenv("SMTP_USERNAME", "").strip()
password = os.getenv("SMTP_PASSWORD", "").strip()

print("Gmail SSL SMTP test")
print("Username configured:", bool(username))
print("Password configured:", bool(password))

try:
    context = ssl.create_default_context()

    with smtplib.SMTP_SSL(
        "smtp.gmail.com",
        465,
        timeout=30,
        context=context
    ) as server:

        print("SSL connection established.")

        server.ehlo()

        print("Testing Gmail authentication...")

        server.login(username, password)

        print("SUCCESS: Gmail authentication completed!")

except Exception as error:
    print("FAILED:", type(error).__name__)
    print("Details:", str(error))
