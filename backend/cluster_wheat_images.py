

from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt

from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA

INPUT_FILE = Path("datasets/processed/wheat_features.csv")
OUTPUT_DIR = Path("datasets/processed")

df = pd.read_csv(INPUT_FILE)

FEATURE_COLUMNS = [
    "brightness",
    "green_coverage_percent",
    "mean_red",
    "mean_green",
    "mean_blue"
]

X = df[FEATURE_COLUMNS]

# Normalize numerical features
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Group images into 3 exploratory clusters
model = KMeans(
    n_clusters=3,
    random_state=42,
    n_init=10
)

df["cluster"] = model.fit_predict(X_scaled)

# Save cluster results
output_file = OUTPUT_DIR / "wheat_cluster_results.csv"
df.to_csv(output_file, index=False)

# Reduce features to 2 dimensions for visualization
pca = PCA(n_components=2)
coordinates = pca.fit_transform(X_scaled)

plt.figure(figsize=(9, 6))
plt.scatter(
    coordinates[:, 0],
    coordinates[:, 1],
    c=df["cluster"],
    alpha=0.6
)

plt.title("Wheat Image Feature Clusters")
plt.xlabel("Principal Component 1")
plt.ylabel("Principal Component 2")
plt.tight_layout()

graph_file = OUTPUT_DIR / "wheat_clusters.png"
plt.savefig(graph_file)
plt.show()

print("\n===== WHEAT CLUSTERING REPORT =====")
print("Total images:", len(df))
print("\nImages in each cluster:")
print(df["cluster"].value_counts().sort_index())
print("\nResults saved:", output_file)
print("Graph saved:", graph_file)
