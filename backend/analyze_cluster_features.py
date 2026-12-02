
import pandas as pd
from pathlib import Path

FEATURES_FILE = Path("datasets/processed/wheat_features.csv")
CLUSTERS_FILE = Path("datasets/processed/wheat_cluster_results.csv")

features = pd.read_csv(FEATURES_FILE)
clusters = pd.read_csv(CLUSTERS_FILE)

# Combine image features with cluster assignments
df = features.merge(
    clusters[["image_name", "cluster"]],
    on="image_name",
    how="inner"
)

if df.empty:
    raise ValueError("No matching images found between the two CSV files.")

# Calculate average feature values for each cluster
summary = df.groupby("cluster").agg(
    image_count=("image_name", "count"),
    avg_brightness=("brightness", "mean"),
    avg_green_coverage=("green_coverage_percent", "mean"),
    avg_red=("mean_red", "mean"),
    avg_green=("mean_green", "mean"),
    avg_blue=("mean_blue", "mean")
).round(2)

print("\nWHEAT CLUSTER FEATURE ANALYSIS")
print("--------------------------------")
print(summary)

output_file = Path("datasets/processed/wheat_cluster_feature_summary.csv")
summary.to_csv(output_file)

print(f"\nSummary saved to: {output_file}")
