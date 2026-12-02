
from pathlib import Path
from PIL import Image
from tqdm import tqdm

SOURCE_DIR = Path("datasets/raw/wheat/train")
OUTPUT_DIR = Path("datasets/processed/wheat")
IMAGE_SIZE = (224, 224)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

image_files = list(SOURCE_DIR.glob("*.jpg"))

print("Total wheat images:", len(image_files))

processed = 0
failed = 0

for image_path in tqdm(image_files, desc="Processing wheat images"):
    try:
        with Image.open(image_path) as image:
            image = image.convert("RGB")
            image = image.resize(IMAGE_SIZE)

            output_path = OUTPUT_DIR / image_path.name
            image.save(output_path, format="JPEG", quality=95)

            processed += 1

    except Exception as error:
        print(f"\nFailed: {image_path.name} - {error}")
        failed += 1

print("\n===== PREPROCESSING REPORT =====")
print("Successfully processed:", processed)
print("Failed images:", failed)
print("Output folder:", OUTPUT_DIR)
