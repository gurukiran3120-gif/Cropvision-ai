

from pathlib import Path
from PIL import Image
import pandas as pd

SOURCE_DIR = Path("datasets/processed/wheat")
OUTPUT_DIR = Path("datasets/processed")

records = []

for image_path in SOURCE_DIR.glob("*.jpg"):
    try:
        with Image.open(image_path) as image:
            records.append({
                "image_name": image_path.name,
                "image_path": str(image_path),
                "width": image.width,
                "height": image.height,
                "crop": "wheat",
                "label": ""
            })
    except Exception as error:
        print("Skipped:", image_path.name, error)

df = pd.DataFrame(records)

output_file = OUTPUT_DIR / "wheat_manifest.csv"
df.to_csv(output_file, index=False)

print("\n===== WHEAT DATASET MANIFEST =====")
print("Total images:", len(df))
print("CSV saved at:", output_file)
print("\nFirst five records:")
print(df.head())
