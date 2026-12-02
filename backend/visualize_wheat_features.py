
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

CSV_PATH = Path("datasets/processed/wheat_features.csv")

df = pd.read_csv(CSV_PATH)

print("\n===== WHEAT FEATURE STATISTICS =====")
print(df.describe())

# Brightness distribution
plt.figure(figsize=(8, 5))
plt.hist(df["brightness"], bins=30)
plt.title("Wheat Image Brightness Distribution")
plt.xlabel("Brightness")
plt.ylabel("Number of Images")
plt.tight_layout()
plt.savefig("datasets/processed/brightness_distribution.png")
plt.show()

# Green coverage distribution
plt.figure(figsize=(8, 5))
plt.hist(df["green_coverage_percent"], bins=30)
plt.title("Wheat Green Coverage Distribution")
plt.xlabel("Green Coverage (%)")
plt.ylabel("Number of Images")
plt.tight_layout()
plt.savefig("datasets/processed/green_coverage_distribution.png")
plt.show()

print("\nGraphs saved successfully!")
