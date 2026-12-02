
from pathlib import Path
from PIL import Image

DATASET_PATH = Path("datasets/processed/wheat")

images = list(DATASET_PATH.glob("*.jpg"))

print("\n===== PROCESSED DATASET VERIFICATION =====")
print("Total processed images:", len(images))

if images:
    for image_path in images[:5]:
        with Image.open(image_path) as img:
            print(image_path.name, "->", img.size)

    print("\nVerification completed!")
else:
    print("No processed images found!")
