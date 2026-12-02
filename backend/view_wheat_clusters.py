
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
from PIL import Image

CSV_PATH = Path("datasets/processed/wheat_cluster_results.csv")
IMAGE_DIR = Path("datasets/processed/wheat")

df = pd.read_csv(CSV_PATH)

print("CSV columns:", df.columns.tolist())

fig, axes = plt.subplots(3, 5, figsize=(15, 10))

for cluster_id in range(3):
    samples = df[df["cluster"] == cluster_id].sample(
        n=min(5, len(df[df["cluster"] == cluster_id])),
        random_state=42
    )

    for col, (_, row) in enumerate(samples.iterrows()):
        image_path = IMAGE_DIR / row["image_name"]

        with Image.open(image_path) as img:
            axes[cluster_id, col].imshow(img.convert("RGB"))

        axes[cluster_id, col].set_title(f"Cluster {cluster_id}")
        axes[cluster_id, col].axis("off")

plt.tight_layout()

output = Path("datasets/processed/wheat_cluster_samples.png")
plt.savefig(output)

print("Visualization saved:", output)

plt.show()
