
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path
from PIL import Image

CSV_FILE = Path("datasets/processed/wheat_outlier_results.csv")
IMAGE_DIR = Path("datasets/processed/wheat")

df = pd.read_csv(CSV_FILE)

# Select images flagged as unusual
outliers = df[
    df["outlier_status"] == "Unusual visual pattern"
].head(15)

if outliers.empty:
    print("No unusual images found.")
    raise SystemExit

fig, axes = plt.subplots(3, 5, figsize=(15, 10))
axes = axes.flatten()

for index, (_, row) in enumerate(outliers.iterrows()):
    image_path = IMAGE_DIR / str(row["image_name"])

    if image_path.exists():
        image = Image.open(image_path).convert("RGB")
        axes[index].imshow(image)
        axes[index].set_title(str(row["image_name"])[:15])
    else:
        axes[index].set_title("Image not found")

    axes[index].axis("off")

for index in range(len(outliers), len(axes)):
    axes[index].axis("off")

plt.suptitle("Unusual Wheat Image Patterns")
plt.tight_layout()

output = Path("datasets/processed/wheat_outlier_samples.png")
plt.savefig(output)
plt.show()

print(f"Visualisation saved: {output}")
print(f"Images displayed: {len(outliers)}")
