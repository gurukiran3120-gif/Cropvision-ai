
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

file_path = Path("datasets/processed/wheat_cluster_feature_summary.csv")
output_dir = Path("datasets/processed")

df = pd.read_csv(file_path)

features = [
    ("avg_brightness", "Average Brightness"),
    ("avg_green_coverage", "Average Green Coverage (%)"),
    ("avg_red", "Average Red Intensity"),
    ("avg_green", "Average Green Intensity"),
    ("avg_blue", "Average Blue Intensity")
]

for column, title in features:
    plt.figure(figsize=(8, 5))

    plt.bar(
        df["cluster"].astype(str),
        df[column]
    )

    plt.title(f"{title} Across Wheat Clusters")
    plt.xlabel("Cluster")
    plt.ylabel(title)
    plt.tight_layout()

    filename = column + "_comparison.png"
    plt.savefig(output_dir / filename)
    plt.close()

print("All cluster comparison graphs generated successfully!")
