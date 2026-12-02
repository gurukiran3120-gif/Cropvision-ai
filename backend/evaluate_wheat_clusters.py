
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

# File locations
CSV_PATH = Path("datasets/processed/wheat_cluster_results.csv")
OUTPUT_DIR = Path("datasets/processed")

# Check whether clustering results exist
if not CSV_PATH.exists():
    raise FileNotFoundError(
        f"Cluster results not found: {CSV_PATH}"
    )

df = pd.read_csv(CSV_PATH)

# Check required columns
required_columns = ["image_name", "cluster"]
missing = [col for col in required_columns if col not in df.columns]

if missing:
    raise ValueError(f"Missing columns: {missing}")

# Display cluster distribution
print("\nWHEAT IMAGE CLUSTER SUMMARY")
print("---------------------------")

summary = df["cluster"].value_counts().sort_index()

for cluster, count in summary.items():
    percentage = count / len(df) * 100
    print(
        f"Cluster {cluster}: {count} images "
        f"({percentage:.2f}%)"
    )

# Plot cluster distribution
plt.figure(figsize=(8, 5))
summary.plot(kind="bar")
plt.title("Wheat Image Distribution Across Clusters")
plt.xlabel("Cluster")
plt.ylabel("Number of Images")
plt.xticks(rotation=0)
plt.tight_layout()

chart_path = OUTPUT_DIR / "wheat_cluster_distribution.png"
plt.savefig(chart_path)
plt.show()

print(f"\nChart saved to: {chart_path}")
print("\nCluster evaluation completed!")

