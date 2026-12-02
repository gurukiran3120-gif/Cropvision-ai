
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path
from PIL import Image

CSV_PATH = Path("datasets/processed/wheat_cluster_results.csv")
IMAGE_DIR = Path("datasets/processed/wheat")

df = pd.read_csv(CSV_PATH)

fig, axes = plt.subplots(3, 5, figsize=(15, 10))

for cluster in sorted(df["cluster"].unique()):
    samples = df[df["cluster"] == cluster].head(5)

    for position, (_, row) in enumerate(samples.iterrows()):
        image_path = IMAGE_DIR / str(row["image_name"])

        if not image_path.exists():
            print(f"Missing image: {image_path}")
            continue

        image = Image.open(image_path).convert("RGB")

        ax = axes[int(cluster), position]
        ax.imshow(image)
        ax.set_title(f"Cluster {cluster}")
        ax.axis("off")

plt.suptitle("Wheat Image Samples by Cluster")
plt.tight_layout()
plt.savefig("datasets/processed/wheat_cluster_samples.png")
plt.show()

print("Cluster sample visualisation completed!")
