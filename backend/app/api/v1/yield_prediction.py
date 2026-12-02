
from pathlib import Path
import json

import joblib
import pandas as pd

from fastapi import APIRouter, HTTPException, Query


router = APIRouter()


# ==================================================
# PROJECT PATH CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[3]

# India model and dataset
MODEL_PATH = (
    BASE_DIR / "ml_models" / "india_wheat_yield_model.joblib"
)

DATA_PATH = (
    BASE_DIR / "datasets" / "processed"
    / "india_wheat_yield_cleaned.csv"
)

# Country model and dataset
COUNTRY_MODEL_PATH = (
    BASE_DIR / "ml_models"
    / "wheat_historical_yield_model.joblib"
)

COUNTRY_DATA_PATH = (
    BASE_DIR / "datasets" / "yield"
    / "wheat_yield.csv"
)

COUNTRY_METADATA_PATH = (
    BASE_DIR / "ml_models"
    / "wheat_historical_yield_metadata.json"
)


# ==================================================
# INDIA MODEL SERVICES
# ==================================================

def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Yield model not found: {MODEL_PATH}"
        )

    return joblib.load(MODEL_PATH)


def load_historical_data():
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Yield dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required_columns = {"year", "wheat_yield"}

    if not required_columns.issubset(df.columns):
        raise ValueError(
            "Dataset must contain year and wheat_yield columns."
        )

    df["year"] = pd.to_numeric(
        df["year"], errors="coerce"
    )

    df["wheat_yield"] = pd.to_numeric(
        df["wheat_yield"], errors="coerce"
    )

    df = df.dropna(
        subset=["year", "wheat_yield"]
    )

    df = df.sort_values(
        "year"
    ).reset_index(drop=True)

    if len(df) < 3:
        raise ValueError(
            "At least three historical records are required."
        )

    return df


# ==================================================
# COUNTRY MODEL SERVICES
# ==================================================

def load_country_model():
    if not COUNTRY_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Country model not found: {COUNTRY_MODEL_PATH}"
        )

    return joblib.load(COUNTRY_MODEL_PATH)


def load_country_yield_data():
    if not COUNTRY_DATA_PATH.exists():
        raise FileNotFoundError(
            f"Country dataset not found: {COUNTRY_DATA_PATH}"
        )

    df = pd.read_csv(COUNTRY_DATA_PATH)

    required_columns = {
        "entity",
        "year",
        "wheat_yield"
    }

    if not required_columns.issubset(df.columns):
        raise ValueError(
            "Dataset must contain entity, year and wheat_yield."
        )

    df["year"] = pd.to_numeric(
        df["year"], errors="coerce"
    )

    df["wheat_yield"] = pd.to_numeric(
        df["wheat_yield"], errors="coerce"
    )

    df["entity"] = (
        df["entity"]
        .astype("string")
        .str.strip()
    )

    df = df.dropna(
        subset=["entity", "year", "wheat_yield"]
    )

    df = df[df["year"] >= 1961].copy()

    df = df.sort_values(
        ["entity", "year"]
    ).reset_index(drop=True)

    return df


def load_country_metadata():
    if not COUNTRY_METADATA_PATH.exists():
        raise FileNotFoundError(
            f"Country metadata not found: {COUNTRY_METADATA_PATH}"
        )

    with open(
        COUNTRY_METADATA_PATH,
        "r",
        encoding="utf-8"
    ) as file:
        return json.load(file)


# ==================================================
# ENDPOINT 1: INDIA MODEL INFORMATION
# ==================================================

@router.get("/model-info")
def model_info():

    try:
        artifact = load_model()

        return {
            "status": "success",
            "model": type(
                artifact["model"]
            ).__name__,

            "training_start_year":
                artifact["training_start_year"],

            "training_end_year":
                artifact["training_end_year"],

            "target_unit":
                artifact["target_unit"],

            "evaluation_mae":
                artifact["evaluation_mae"],

            "evaluation_rmse":
                artifact["evaluation_rmse"],

            "baseline_mae":
                artifact["baseline_mae"],

            "baseline_outperformed":
                artifact["baseline_outperformed"],

            "scope":
                "India national-level wheat yield",

            "prediction_scope":
                "India national-level wheat yield"
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 2: INDIA HISTORICAL DATA
# ==================================================

@router.get("/historical-data")
def historical_data(
    start_year: int = Query(default=1961, ge=1900),
    end_year: int = Query(default=2024, ge=1900)
):

    try:
        if start_year > end_year:
            raise HTTPException(
                status_code=400,
                detail="Start year cannot be greater than end year."
            )

        df = load_historical_data()

        filtered_df = df[
            (df["year"] >= start_year)
            & (df["year"] <= end_year)
        ].copy()

        if filtered_df.empty:
            raise HTTPException(
                status_code=404,
                detail="No historical records found."
            )

        highest_record = filtered_df.loc[
            filtered_df["wheat_yield"].idxmax()
        ]

        lowest_record = filtered_df.loc[
            filtered_df["wheat_yield"].idxmin()
        ]

        records = [
            {
                "year": int(row.year),
                "yield_tonnes_per_hectare": round(
                    float(row.wheat_yield), 4
                )
            }
            for row in filtered_df.itertuples()
        ]

        return {
            "status": "success",
            "crop": "Wheat",
            "country": "India",
            "unit": "tonnes_per_hectare",
            "scope": "National-level historical yield",
            "record_count": len(records),

            "start_year": int(
                filtered_df["year"].min()
            ),

            "end_year": int(
                filtered_df["year"].max()
            ),

            "average_yield": round(
                float(filtered_df["wheat_yield"].mean()), 4
            ),

            "highest_yield": {
                "year": int(highest_record["year"]),
                "value": round(
                    float(highest_record["wheat_yield"]), 4
                )
            },

            "lowest_yield": {
                "year": int(lowest_record["year"]),
                "value": round(
                    float(lowest_record["wheat_yield"]), 4
                )
            },

            "records": records
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 3: INDIA NEXT-YEAR FORECAST
# ==================================================

@router.get("/predict-next-year")
def predict_next_year(
    year: int = Query(default=2025, ge=2025, le=2030)
):

    try:
        artifact = load_model()
        df = load_historical_data()

        model = artifact["model"]
        features = artifact["features"]

        latest_year = int(df["year"].max())

        if year <= latest_year:
            raise HTTPException(
                status_code=400,
                detail=f"Requested year must be after {latest_year}."
            )

        history = (
            df["wheat_yield"]
            .tail(3)
            .astype(float)
            .tolist()
        )

        prediction = None

        for forecast_year in range(
            latest_year + 1,
            year + 1
        ):

            input_data = pd.DataFrame([{
                "year": forecast_year,
                "lag_1": history[-1],
                "lag_2": history[-2],
                "rolling_mean_3": sum(history[-3:]) / 3
            }])

            input_data = input_data[features]

            prediction = float(
                model.predict(input_data)[0]
            )

            history.append(prediction)

        latest_actual_yield = round(
            float(df["wheat_yield"].iloc[-1]), 4
        )

        scope = "India national-level wheat yield"
        method = "Recursive historical regression"

        warning = (
            "Experimental national-level historical forecast. "
            "Not validated for individual farm yield estimation. "
            "Multi-year forecasts accumulate prediction uncertainty."
        )

        return {
            "status": "success",
            "model": type(model).__name__,
            "forecast_year": year,

            "predicted_yield_tonnes_per_hectare":
                round(prediction, 4),

            "latest_observed_year": latest_year,

            "latest_observed_yield_tonnes_per_hectare":
                latest_actual_yield,

            "latest_actual_year": latest_year,

            "latest_actual_yield_tonnes_per_hectare":
                latest_actual_yield,

            "prediction_scope": scope,
            "scope": scope,

            "forecast_method": method,
            "method": method,

            "is_experimental": True,
            "experimental": True,

            "warning": warning
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 4: COUNTRY MODEL INFORMATION
# ==================================================

@router.get("/country-model-info")
def country_model_info():

    try:
        model = load_country_model()
        metadata = load_country_metadata()

        return {
            "status": "success",

            "model": type(
                model.named_steps["regressor"]
            ).__name__,

            "training_records":
                metadata["training_records"],

            "countries":
                metadata["countries"],

            "training_year_start":
                metadata["training_year_start"],

            "training_year_end":
                metadata["training_year_end"],

            "features":
                metadata["features"],

            "evaluation":
                metadata["evaluation"],

            "evaluation_method":
                metadata["evaluation_method"],

            "prediction_scope":
                "Country-level wheat yield",

            "forecast_type":
                "One-step-ahead prediction using previous observed yield values",

            "unit":
                "tonnes_per_hectare",

            "is_experimental": True
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 5: AVAILABLE COUNTRIES / REGIONS
# ==================================================

@router.get("/countries")
def get_available_countries():

    try:
        df = load_country_yield_data()

        countries = sorted(
            df["entity"]
            .dropna()
            .astype(str)
            .unique()
            .tolist(),
            key=str.casefold
        )

        if not countries:
            raise HTTPException(
                status_code=404,
                detail="No countries found in the dataset."
            )

        return {
            "status": "success",
            "total_countries": len(countries),
            "countries": countries
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 6: COUNTRY-LEVEL YIELD PREDICTION
# ==================================================

@router.get("/predict-country-yield")
def predict_country_yield(
    entity: str = Query(
        ...,
        min_length=1
    ),

    forecast_year: int = Query(
        ...,
        ge=1962,
        le=2030
    )
):

    try:
        model = load_country_model()
        df = load_country_yield_data()

        entity = entity.strip()

        if not entity:
            raise HTTPException(
                status_code=400,
                detail="Country name cannot be empty."
            )

        country_df = df[
            df["entity"].str.casefold()
            == entity.casefold()
        ].copy()

        if country_df.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No wheat yield history found for {entity}."
            )

        country_df = country_df.sort_values(
            "year"
        ).reset_index(drop=True)

        latest_record = country_df.iloc[-1]

        latest_year = int(
            latest_record["year"]
        )

        latest_entity = str(
            latest_record["entity"]
        )

        if forecast_year != latest_year + 1:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Only the next calendar year can be predicted. "
                    f"Latest available year for {latest_entity} "
                    f"is {latest_year}. "
                    f"Please request {latest_year + 1}."
                )
            )

        previous_records = country_df.tail(3)

        if previous_records.empty:
            raise HTTPException(
                status_code=400,
                detail="Historical observations are required."
            )

        previous_yield = float(
            previous_records.iloc[-1]["wheat_yield"]
        )

        previous_3_avg = float(
            previous_records["wheat_yield"].mean()
        )

        input_data = pd.DataFrame([{
            "entity": latest_entity,
            "year": forecast_year,
            "previous_yield": previous_yield,
            "previous_3_avg": previous_3_avg
        }])

        prediction = float(
            model.predict(input_data)[0]
        )

        if not pd.notna(prediction):
            raise ValueError(
                "The model returned an invalid prediction."
            )

        return {
            "status": "success",
            "entity": latest_entity,
            "crop": "Wheat",
            "forecast_year": forecast_year,

            "predicted_yield_tonnes_per_hectare":
                round(prediction, 4),

            "latest_observed_year": latest_year,

            "latest_observed_yield_tonnes_per_hectare":
                round(previous_yield, 4),

            "previous_three_observations_average":
                round(previous_3_avg, 4),

            "model": "Historical Feature Random Forest",

            "prediction_scope":
                "Country-level historical wheat yield",

            "forecast_method":
                "One-step-ahead historical regression",

            "is_experimental": True,

            "warning": (
                "Experimental country-level yield prediction. "
                "This is not an individual farm yield estimate. "
                "The model requires historical country-level "
                "observations and is not validated for unseen countries."
            )
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# ==================================================
# ENDPOINT 7: COUNTRY-LEVEL HISTORICAL DATA
# ==================================================

@router.get("/country-history")
def country_history(
    entity: str = Query(
        ...,
        min_length=1,
        description="Country or region name, for example India or China"
    )
):

    try:
        entity = entity.strip()

        if not entity:
            raise HTTPException(
                status_code=400,
                detail="Country or region name cannot be empty."
            )

        df = load_country_yield_data()

        country_df = df[
            df["entity"].str.casefold()
            == entity.casefold()
        ].copy()

        if country_df.empty:
            raise HTTPException(
                status_code=404,
                detail=f"No historical wheat yield data found for {entity}."
            )

        country_df = country_df.sort_values(
            "year"
        ).reset_index(drop=True)

        latest_record = country_df.iloc[-1]

        highest_record = country_df.loc[
            country_df["wheat_yield"].idxmax()
        ]

        lowest_record = country_df.loc[
            country_df["wheat_yield"].idxmin()
        ]

        records = [
            {
                "year": int(row.year),
                "yield_tonnes_per_hectare": round(
                    float(row.wheat_yield), 4
                )
            }
            for row in country_df.itertuples()
        ]

        return {
            "status": "success",

            "entity": str(latest_record["entity"]),

            "crop": "Wheat",

            "unit": "tonnes_per_hectare",

            "record_count": len(records),

            "latest_observed_year": int(
                latest_record["year"]
            ),

            "latest_observed_yield": round(
                float(latest_record["wheat_yield"]), 4
            ),

            "average_yield": round(
                float(country_df["wheat_yield"].mean()), 4
            ),

            "highest_yield": {
                "year": int(highest_record["year"]),
                "value": round(
                    float(highest_record["wheat_yield"]), 4
                )
            },

            "lowest_yield": {
                "year": int(lowest_record["year"]),
                "value": round(
                    float(lowest_record["wheat_yield"]), 4
                )
            },

            "records": records
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
