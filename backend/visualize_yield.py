
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# File paths
DATA_PATH = Path("datasets/processed/india_wheat_yield_cleaned.csv")
MODEL_DIR = Path("ml_models")
MODEL_PATH = MODEL_DIR / "india_wheat_yield_model.joblib"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# Load dataset
df = pd.read_csv(DATA_PATH)
df = df.sort_values("year").reset_index(drop=True)

# Create historical features
df["lag_1"] = df["wheat_yield"].shift(1)
df["lag_2"] = df["wheat_yield"].shift(2)
df["rolling_mean_3"] = (
    df["wheat_yield"].shift(1).rolling(window=3).mean()
)

df = df.dropna().reset_index(drop=True)

FEATURES = ["year", "lag_1", "lag_2", "rolling_mean_3"]
TARGET = "wheat_yield"

# Chronological split: train through 2014, test from 2015
train = df[df["year"] <= 2014].copy()
test = df[df["year"] > 2014].copy()

if train.empty or test.empty:
    raise ValueError("Not enough records for the selected train/test split.")

X_train = train[FEATURES]
y_train = train[TARGET]

X_test = test[FEATURES]
y_test = test[TARGET]

# Train Random Forest
model = RandomForestRegressor(
    n_estimators=200,
    max_depth=3,
    min_samples_leaf=2,
    random_state=42
)

model.fit(X_train, y_train)

# Model predictions
predictions = model.predict(X_test)

# Previous-year baseline
baseline_predictions = test["lag_1"].to_numpy()

# Evaluation
mae = mean_absolute_error(y_test, predictions)
rmse = np.sqrt(mean_squared_error(y_test, predictions))
r2 = r2_score(y_test, predictions)

baseline_mae = mean_absolute_error(y_test, baseline_predictions)

print("\n========== RANDOM FOREST RESULTS ==========")
print("Training records:", len(train))
print("Testing records:", len(test))
print(f"MAE: {mae:.4f} tonnes/hectare")
print(f"RMSE: {rmse:.4f} tonnes/hectare")
print(f"R2 Score: {r2:.4f}")

print("\n========== BASELINE COMPARISON ==========")
print(f"Previous-year baseline MAE: {baseline_mae:.4f}")
print(f"Random Forest MAE: {mae:.4f}")

print("\n========== TEST PREDICTIONS ==========")
results = test[["year", "wheat_yield"]].copy()
results["predicted_yield"] = predictions
results["baseline_yield"] = baseline_predictions

print(results.to_string(index=False))

# Save model and feature information
joblib.dump(
    {
        "model": model,
        "features": FEATURES,
        "training_end_year": int(train["year"].max()),
        "target_unit": "tonnes_per_hectare"
    },
    MODEL_PATH
)

print("\nModel saved successfully:", MODEL_PATH)
