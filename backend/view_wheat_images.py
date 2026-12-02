
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
from PIL import Image

CSV_PATH = Path("datasets/processed/wheat_cluster_results.csv")
IMAGE_DIR = Path("datasets/processed/wheat")

df = pd.read_csv(CSV_PATH)

print("Available columns:", df.columns.tolist())

fig, axes = plt.subplots(3, 5, figsize=(16, 10))

for cluster_id in range(3):

    cluster_images = df[df["cluster"] == cluster_id]

    samples = cluster_images.sample(
        n=min(5, len(cluster_images)),
        random_state=42
    )

    for column, (_, row) in enumerate(samples.iterrows()):

        image_path = IMAGE_DIR / str(row["image_name"])

        with Image.open(image_path) as image:
            axes[cluster_id, column].imshow(image.convert("RGB"))

        axes[cluster_id, column].set_title(
            f"Cluster {cluster_id}"
        )

        axes[cluster_id, column].axis("off")

plt.suptitle("CropVision AI - Wheat Image Clusters")
plt.tight_layout()

output = Path("datasets/processed/wheat_cluster_samples.png")

plt.savefig(output)
plt.show()

print("Cluster visualization saved:", output)
