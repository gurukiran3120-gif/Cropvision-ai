

import pandas as pd
from pathlib import Path

DATASET_PATH = Path("datasets/yield/wheat_yield.csv")

df = pd.read_csv(DATASET_PATH)

print("\n========== DATASET INFORMATION ==========")
print("Dataset shape:", df.shape)

print("\n========== COLUMN INFORMATION ==========")
print(df.info())

print("\n========== MISSING VALUES ==========")
print(df.isnull().sum())

print("\n========== DUPLICATE RECORDS ==========")
print(df.duplicated().sum())

print("\n========== YEAR RANGE ==========")
print("Start year:", df["year"].min())
print("End year:", df["year"].max())

print("\n========== YIELD STATISTICS ==========")
print(df["wheat_yield"].describe())

print("\n========== TOP 10 COUNTRIES ==========")
print(df["entity"].value_counts().head(10))

print("\n========== INDIA WHEAT YIELD ==========")
india = df[df["entity"].str.lower() == "india"]
print(india.tail(10).to_string(index=False))

print("\nDataset inspection completed!")
