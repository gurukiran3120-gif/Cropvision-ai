
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# --------------------------------
# 1. Paths
# --------------------------------

DATA_PATH = Path("datasets/processed/india_wheat_yield_cleaned.csv")
MODEL_DIR = Path("ml_models")
MODEL_PATH = MODEL_DIR / "india_wheat_yield_model.joblib"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# --------------------------------
# 2. Load dataset
# --------------------------------

df = pd.read_csv(DATA_PATH)
df = df.sort_values("year").reset_index(drop=True)

print("\nOriginal records:", len(df))

# --------------------------------
# 3. Feature engineering
# --------------------------------

df["lag_1"] = df["wheat_yield"].shift(1)
df["lag_2"] = df["wheat_yield"].shift(2)

df["rolling_mean_3"] = (
    df["wheat_yield"].shift(1).rolling(3).mean()
)

df = df.dropna().reset_index(drop=True)

FEATURES = ["year", "lag_1", "lag_2", "rolling_mean_3"]
TARGET = "wheat_yield"

# --------------------------------
# 4. Chronological evaluation
# --------------------------------

train = df[df["year"] <= 2014]
test = df[df["year"] > 2014]

X_train = train[FEATURES]
y_train = train[TARGET]

X_test = test[FEATURES]
y_test = test[TARGET]

# --------------------------------
# 5. Train evaluation model
# --------------------------------

evaluation_model = RandomForestRegressor(
    n_estimators=200,
    max_depth=3,
    min_samples_leaf=2,
    random_state=42
)

evaluation_model.fit(X_train, y_train)

predictions = evaluation_model.predict(X_test)

# Previous-year baseline
baseline_predictions = test["lag_1"].to_numpy()

# --------------------------------
# 6. Evaluation metrics
# --------------------------------

mae = mean_absolute_error(y_test, predictions)

rmse = np.sqrt(
    mean_squared_error(y_test, predictions)
)

r2 = r2_score(y_test, predictions)

baseline_mae = mean_absolute_error(
    y_test, baseline_predictions
)

print("\n========== MODEL EVALUATION ==========")
print(f"Random Forest MAE: {mae:.4f}")
print(f"Random Forest RMSE: {rmse:.4f}")
print(f"Random Forest R2: {r2:.4f}")
print(f"Previous-year baseline MAE: {baseline_mae:.4f}")

if mae >= baseline_mae:
    print("\nWARNING: Random Forest did not beat the baseline.")
else:
    print("\nRandom Forest outperformed the baseline.")

# --------------------------------
# 7. Train final model on all data
# --------------------------------

final_model = RandomForestRegressor(
    n_estimators=200,
    max_depth=3,
    min_samples_leaf=2,
    random_state=42
)

final_model.fit(df[FEATURES], df[TARGET])

# --------------------------------
# 8. Save final model and metadata
# --------------------------------

joblib.dump(
    {
        "model": final_model,
        "features": FEATURES,
        "training_start_year": int(df["year"].min()),
        "training_end_year": int(df["year"].max()),
        "target_unit": "tonnes_per_hectare",
        "evaluation_mae": float(mae),
        "evaluation_rmse": float(rmse),
        "evaluation_r2": float(r2),
        "baseline_mae": float(baseline_mae),
        "baseline_outperformed": bool(mae < baseline_mae)
    },
    MODEL_PATH
)

print("\n========== FINAL MODEL ==========")
print("Training period:", df["year"].min(), "-", df["year"].max())
print("Model saved:", MODEL_PATH)
print("Training completed!")
