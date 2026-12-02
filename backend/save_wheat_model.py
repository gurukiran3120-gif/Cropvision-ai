
import pandas as pd
import joblib

from pathlib import Path
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest

# Paths
DATASET_PATH = Path("datasets/processed/wheat_features.csv")
MODEL_DIR = Path("ml_models")
MODEL_PATH = MODEL_DIR / "wheat_outlier_pipeline.joblib"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# Load image features
df = pd.read_csv(DATASET_PATH)

FEATURE_COLUMNS = [
    "brightness",
    "green_coverage_percent",
    "mean_red",
    "mean_green",
    "mean_blue"
]

X = df[FEATURE_COLUMNS]

# Build reusable ML pipeline
pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("model", IsolationForest(
        n_estimators=100,
        contamination=0.05,
        random_state=42
    ))
])

# Train model
pipeline.fit(X)

# Save model
joblib.dump(pipeline, MODEL_PATH)

print("Wheat ML model trained and saved successfully!")
print(f"Training images: {len(X)}")
print(f"Model location: {MODEL_PATH}")
