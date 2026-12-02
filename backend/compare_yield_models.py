
import pandas as pd
import numpy as np

from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.ensemble import RandomForestRegressor

df = pd.read_csv(
    "datasets/processed/india_wheat_yield_cleaned.csv"
).sort_values("year").reset_index(drop=True)

df["lag_1"] = df["wheat_yield"].shift(1)
df["lag_2"] = df["wheat_yield"].shift(2)
df["rolling_mean_3"] = (
    df["wheat_yield"].shift(1).rolling(3).mean()
)

df = df.dropna().reset_index(drop=True)

train = df[df["year"] <= 2014]
test = df[df["year"] > 2014]

X_train = train[["year", "lag_1", "lag_2", "rolling_mean_3"]]
y_train = train["wheat_yield"]

X_test = test[["year", "lag_1", "lag_2", "rolling_mean_3"]]
y_test = test["wheat_yield"]

models = {
    "Linear Regression": LinearRegression(),
    "Polynomial Regression": make_pipeline(
        PolynomialFeatures(degree=2, include_bias=False),
        LinearRegression()
    ),
    "Random Forest": RandomForestRegressor(
        n_estimators=200,
        max_depth=3,
        min_samples_leaf=2,
        random_state=42
    )
}

baseline = test["lag_1"].to_numpy()

print("\n========== MODEL COMPARISON ==========")
print(
    "Previous-year baseline MAE:",
    round(mean_absolute_error(y_test, baseline), 4)
)

for name, model in models.items():
    model.fit(X_train, y_train)
    predictions = model.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    rmse = np.sqrt(mean_squared_error(y_test, predictions))

    print(f"\n{name}")
    print("MAE:", round(mae, 4))
    print("RMSE:", round(rmse, 4))

print("\nComparison completed!")
