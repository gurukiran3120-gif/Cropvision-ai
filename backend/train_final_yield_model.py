
import pandas as pd
import joblib

from pathlib import Path
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error
import numpy as np

DATA_PATH = Path("datasets/processed/india_wheat_yield_cleaned.csv")
MODEL_DIR = Path("ml_models")
MODEL_PATH = MODEL_DIR / "india_wheat_yield_model.joblib"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# Load data
df = pd.read_csv(DATA_PATH)
df = df.sort_values("year").reset_index(drop=True)

# Create historical features
df["lag_1"] = df["wheat_yield"].shift(1)
df["lag_2"] = df["wheat_yield"].shift(2)
df["rolling_mean_3"] = (
    df["wheat_yield"].shift(1).rolling(3).mean()
)

df = df.dropna().reset_index(drop=True)

FEATURES = ["year", "lag_1", "lag_2", "rolling_mean_3"]
TARGET = "wheat_yield"

# Chronological evaluation
train = df[df["year"] <= 2014]
test = df[df["year"] > 2014]

evaluation_model = LinearRegression()

evaluation_model.fit(train[FEATURES], train[TARGET])

predictions = evaluation_model.predict(test[FEATURES])

mae = mean_absolute_error(test[TARGET], predictions)
rmse = np.sqrt(mean_squared_error(test[TARGET], predictions))

baseline_mae = mean_absolute_error(
    test[TARGET], test["lag_1"]
)

print("\nLINEAR REGRESSION EVALUATION")
print("MAE:", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("Previous-year baseline MAE:", round(baseline_mae, 4))

# Train final model on all available historical data
final_model = LinearRegression()
final_model.fit(df[FEATURES], df[TARGET])

# Save model and metadata
joblib.dump(
    {
        "model": final_model,
        "features": FEATURES,
        "training_start_year": int(df["year"].min()),
        "training_end_year": int(df["year"].max()),
        "target_unit": "tonnes_per_hectare",
        "evaluation_mae": float(mae),
        "evaluation_rmse": float(rmse),
        "baseline_mae": float(baseline_mae),
        "baseline_outperformed": bool(mae < baseline_mae)
    },
    MODEL_PATH
)

print("\nFinal Linear Regression model saved:", MODEL_PATH)
print("Training period:", df["year"].min(), "-", df["year"].max())
