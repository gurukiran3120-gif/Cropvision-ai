
import json
import uuid
import urllib.request
import urllib.error
from io import BytesIO

from PIL import Image


BASE_URL = "http://127.0.0.1:8001/api/v1/images"


# --------------------------------------------------
# CREATE TEST IMAGES
# --------------------------------------------------

def create_test_image(image_format="JPEG", size=(256, 256)):
    image = Image.new("RGB", size, color=(60, 150, 70))

    buffer = BytesIO()
    image.save(buffer, format=image_format)

    return buffer.getvalue()


# --------------------------------------------------
# MULTIPART REQUEST HELPER
# --------------------------------------------------

def create_multipart(fields, file_content=None, filename=None,
                     content_type=None):

    boundary = "----CropVisionTest" + uuid.uuid4().hex

    body = bytearray()

    for name, value in fields.items():
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(
            f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode()
        )
        body.extend(str(value).encode())
        body.extend(b"\r\n")

    if file_content is not None:
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(
            (
                f'Content-Disposition: form-data; '
                f'name="file"; filename="{filename}"\r\n'
            ).encode()
        )
        body.extend(
            f"Content-Type: {content_type}\r\n\r\n".encode()
        )
        body.extend(file_content)
        body.extend(b"\r\n")

    body.extend(f"--{boundary}--\r\n".encode())

    return bytes(body), boundary


# --------------------------------------------------
# API REQUEST HELPER
# --------------------------------------------------

def api_post(endpoint, fields=None, file_content=None,
             filename="test_image.jpg",
             content_type="image/jpeg"):

    body, boundary = create_multipart(
        fields or {},
        file_content,
        filename,
        content_type
    )

    request = urllib.request.Request(
        f"{BASE_URL}{endpoint}",
        data=body,
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Accept": "application/json"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.HTTPError as error:
        response_body = error.read().decode(
            "utf-8", errors="replace"
        )

        try:
            response_data = json.loads(response_body)
        except json.JSONDecodeError:
            response_data = {"detail": response_body}

        return error.code, response_data

    except urllib.error.URLError as error:
        raise AssertionError(
            f"Cannot connect to CropVision backend: {error}"
        ) from error


# --------------------------------------------------
# TEST 1: SUCCESSFUL IMAGE UPLOAD
# --------------------------------------------------

def test_image_upload_success():

    image = create_test_image()

    status, data = api_post(
        "/upload",
        file_content=image
    )

    assert status == 200
    assert data["status"] == "success"
    assert data["message"] == "Image uploaded successfully."
    assert data["image_name"].endswith(".jpg")

    dimensions = data["image_dimensions"]

    assert dimensions["width"] == 256
    assert dimensions["height"] == 256

    assert "visual_features" in data

    print("\nImage upload test passed.")


# --------------------------------------------------
# TEST 2: SUCCESSFUL IMAGE ANALYSIS
# --------------------------------------------------

def test_image_analysis_success():

    image = create_test_image()

    status, data = api_post(
        "/analyze",
        file_content=image
    )

    assert status == 200
    assert data["status"] == "success"
    assert data["message"] == "Image analysis completed."

    assert data["image_dimensions"]["width"] == 256
    assert data["image_dimensions"]["height"] == 256

    features = data["visual_features"]

    required_features = [
        "brightness",
        "green_coverage_percent",
        "yellow_coverage_percent",
        "brown_coverage_percent",
        "mean_red",
        "mean_green",
        "mean_blue"
    ]

    for feature in required_features:
        assert feature in features
        assert isinstance(features[feature], (int, float))

    assert "visual_analysis" in data
    assert "note" in data

    print("\nImage analysis test passed.")


# --------------------------------------------------
# TEST 3: INVALID IMAGE FILE
# --------------------------------------------------

def test_invalid_image_upload():

    invalid_content = b"This is not a valid image file."

    status, data = api_post(
        "/upload",
        file_content=invalid_content,
        filename="invalid.jpg"
    )

    assert status == 400
    assert "valid image" in data["detail"].lower()

    print("\nInvalid image validation test passed.")


# --------------------------------------------------
# TEST 4: UNSUPPORTED IMAGE FORMAT
# --------------------------------------------------

def test_unsupported_image_format():

    gif_image = create_test_image("GIF")

    status, data = api_post(
        "/upload",
        file_content=gif_image,
        filename="test.gif",
        content_type="image/gif"
    )

    assert status == 400
    assert "JPEG and PNG" in data["detail"]

    print("\nUnsupported image format test passed.")


# --------------------------------------------------
# TEST 5: EMPTY IMAGE FILE
# --------------------------------------------------

def test_empty_image_upload():

    status, data = api_post(
        "/upload",
        file_content=b"",
        filename="empty.jpg"
    )

    assert status == 400
    assert "empty" in data["detail"].lower()

    print("\nEmpty image validation test passed.")


# --------------------------------------------------
# TEST 6: IMAGE SIZE LIMIT
# --------------------------------------------------

def test_image_size_limit():

    oversized_content = b"A" * (10 * 1024 * 1024 + 1)

    status, data = api_post(
        "/upload",
        file_content=oversized_content,
        filename="oversized.jpg"
    )

    assert status == 413
    assert "10 MB" in data["detail"]

    print("\nImage size validation test passed.")
