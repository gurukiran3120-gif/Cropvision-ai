
import pandas as pd
from pathlib import Path

INPUT_FILE = Path("datasets/yield/wheat_yield.csv")
OUTPUT_DIR = Path("datasets/processed")
OUTPUT_FILE = OUTPUT_DIR / "india_wheat_yield_cleaned.csv"

# Create output directory
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Load dataset
df = pd.read_csv(INPUT_FILE)

print("Original dataset:", df.shape)

# Clean column names
df.columns = df.columns.str.strip().str.lower()

# Remove missing and duplicate records
df = df.dropna(subset=["entity", "year", "wheat_yield"])
df = df.drop_duplicates()

# Select India records
india = df[df["entity"].str.strip().str.lower() == "india"].copy()

# Convert columns to numeric
india["year"] = pd.to_numeric(india["year"], errors="coerce")
india["wheat_yield"] = pd.to_numeric(
    india["wheat_yield"], errors="coerce"
)

# Remove invalid records
india = india.dropna(subset=["year", "wheat_yield"])
india = india[
    (india["year"] >= 1961) &
    (india["year"] <= 2024) &
    (india["wheat_yield"] > 0)
]

# Sort chronologically
india = india.sort_values("year")

# Save cleaned dataset
india.to_csv(OUTPUT_FILE, index=False)

print("\n========== CLEANED INDIA DATASET ==========")
print("Total records:", len(india))
print("Year range:", india["year"].min(), "-", india["year"].max())
print("\nFirst 5 records:")
print(india.head().to_string(index=False))

print("\nLatest 10 records:")
print(india.tail(10).to_string(index=False))

print("\nSaved to:", OUTPUT_FILE)
print("\nDataset preparation completed!")
