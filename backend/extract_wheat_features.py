
from pathlib import Path
import cv2
import numpy as np
import pandas as pd
from tqdm import tqdm

INPUT_DIR = Path("datasets/processed/wheat")
OUTPUT_FILE = Path("datasets/processed/wheat_features.csv")

records = []

for image_path in tqdm(sorted(INPUT_DIR.glob("*.jpg"))):
    image = cv2.imread(str(image_path))

    if image is None:
        print("Skipped:", image_path.name)
        continue

    rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

    # Average brightness
    brightness = float(hsv[:, :, 2].mean())

    # Basic green-pixel detection
    lower_green = np.array([35, 40, 40])
    upper_green = np.array([85, 255, 255])

    green_mask = cv2.inRange(
        hsv, lower_green, upper_green
    )

    green_coverage = float(
        np.count_nonzero(green_mask) / green_mask.size * 100
    )

    mean_rgb = rgb.mean(axis=(0, 1))

    records.append({
        "image_name": image_path.name,
        "brightness": round(brightness, 2),
        "green_coverage_percent": round(green_coverage, 2),
        "mean_red": round(float(mean_rgb[0]), 2),
        "mean_green": round(float(mean_rgb[1]), 2),
        "mean_blue": round(float(mean_rgb[2]), 2)
    })

df = pd.DataFrame(records)
OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
df.to_csv(OUTPUT_FILE, index=False)

print("\n===== WHEAT FEATURE EXTRACTION =====")
print("Images analyzed:", len(df))
print("Saved to:", OUTPUT_FILE)
print(df.head())
