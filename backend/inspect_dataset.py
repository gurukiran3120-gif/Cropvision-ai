
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from collections import Counter

DATASET_PATH = Path("datasets/raw/wheat/train")

valid_images = 0
invalid_images = 0
image_sizes = Counter()

for image_path in DATASET_PATH.iterdir():
    if image_path.suffix.lower() not in [".jpg", ".jpeg", ".png"]:
        continue

    try:
        with Image.open(image_path) as img:
            img.verify()

        with Image.open(image_path) as img:
            valid_images += 1
            image_sizes[img.size] += 1

    except (UnidentifiedImageError, OSError):
        invalid_images += 1

print("\n===== IMAGE QUALITY REPORT =====")
print("Valid images:", valid_images)
print("Invalid images:", invalid_images)

print("\nMost common image dimensions:")
for size, count in image_sizes.most_common(10):
    print(size, ":", count)

print("\nImage quality check completed!")
