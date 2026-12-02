
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

features_file = Path("datasets/processed/wheat_features.csv")
clusters_file = Path("datasets/processed/wheat_cluster_results.csv")

features = pd.read_csv(features_file)
clusters = pd.read_csv(clusters_file)

df = features.merge(
    clusters[["image_name", "cluster"]],
    on="image_name"
)

feature_columns = [
    "brightness",
    "green_coverage_percent",
    "mean_red",
    "mean_green",
    "mean_blue"
]

X = df[feature_columns]

# Standardise features
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Reduce to two principal components
pca = PCA(n_components=2)
X_pca = pca.fit_transform(X_scaled)

# Save PCA results
pca_df = pd.DataFrame({
    "PC1": X_pca[:, 0],
    "PC2": X_pca[:, 1],
    "cluster": df["cluster"]
})

pca_df.to_csv(
    "datasets/processed/wheat_pca_results.csv",
    index=False
)

# Plot clusters
plt.figure(figsize=(10, 7))

for cluster in sorted(pca_df["cluster"].unique()):
    subset = pca_df[pca_df["cluster"] == cluster]

    plt.scatter(
        subset["PC1"],
        subset["PC2"],
        label=f"Cluster {cluster}",
        alpha=0.5,
        s=15
    )

plt.title("PCA Visualization of Wheat Image Clusters")
plt.xlabel("Principal Component 1")
plt.ylabel("Principal Component 2")
plt.legend()
plt.tight_layout()

plt.savefig("datasets/processed/wheat_pca_visualization.png")
plt.show()

print("Explained variance ratio:", pca.explained_variance_ratio_)
print("Total variance explained:", pca.explained_variance_ratio_.sum())
print("PCA analysis completed successfully!")
