
import json
import urllib.request
import urllib.error
from urllib.parse import urlencode

BASE_URL = "http://127.0.0.1:8001/api/v1/yield"


def api_get(endpoint, params=None):
    url = f"{BASE_URL}{endpoint}"

    if params:
        url += "?" + urlencode(params)

    request = urllib.request.Request(
        url,
        headers={"Accept": "application/json"}
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            assert response.status == 200
            return json.loads(response.read().decode("utf-8"))

    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise AssertionError(
            f"API returned HTTP {error.code}: {body}"
        ) from error

    except urllib.error.URLError as error:
        raise AssertionError(
            f"Cannot connect to CropVision backend: {error}"
        ) from error


# TEST 1: Country model information
def test_country_model_information():
    data = api_get("/country-model-info")

    assert data["status"] == "success"
    assert data["model"] == "RandomForestRegressor"
    assert data["training_records"] == 9555
    assert data["countries"] == 174

    evaluation = data["evaluation"]

    assert abs(evaluation["test_mae"] - 0.3614) < 0.0001
    assert abs(evaluation["test_rmse"] - 0.5863) < 0.0001
    assert abs(evaluation["test_r2"] - 0.9082) < 0.0001

    print("\nCountry model information test passed.")


# TEST 2: Country list
def test_country_list():
    data = api_get("/countries")

    if isinstance(data, list):
        entities = data
    else:
        entities = (
            data.get("countries")
            or data.get("entities")
            or data.get("data")
            or []
        )

    assert isinstance(entities, list)
    assert len(entities) > 0
    assert "India" in entities

    print(
        f"\nCountry list test passed. "
        f"Entities: {len(entities)}"
    )


# TEST 3: India historical yield data
def test_india_historical_data():
    data = api_get(
        "/country-history",
        {"entity": "India"}
    )

    assert data["status"] == "success"
    assert data["entity"] == "India"
    assert data["crop"] == "Wheat"
    assert data["record_count"] > 0
    assert data["latest_observed_year"] == 2024
    assert data["latest_observed_yield"] > 0

    assert isinstance(data["records"], list)
    assert len(data["records"]) == data["record_count"]

    print(
        "\nIndia historical data test passed. "
        f"Records: {data['record_count']}"
    )


# TEST 4: India next-year prediction
def test_india_next_year_prediction():
    history = api_get(
        "/country-history",
        {"entity": "India"}
    )

    next_year = history["latest_observed_year"] + 1

    data = api_get(
        "/predict-country-yield",
        {
            "entity": "India",
            "forecast_year": next_year
        }
    )

    assert data["status"] == "success"
    assert data["entity"] == "India"
    assert data["forecast_year"] == next_year

    predicted_yield = data["predicted_yield_tonnes_per_hectare"]

    assert isinstance(predicted_yield, (int, float))
    assert predicted_yield > 0

    print(
        f"\nIndia prediction test passed. "
        f"Forecast year: {next_year}, "
        f"Predicted yield: {predicted_yield}"
    )


# TEST 5: Multiple country and region predictions
def test_multiple_country_predictions():
    countries = [
        "United States",
        "China",
        "Brazil",
        "World"
    ]

    for country in countries:

        history = api_get(
            "/country-history",
            {"entity": country}
        )

        assert history["status"] == "success", (
            f"History failed for {country}"
        )

        next_year = history["latest_observed_year"] + 1

        prediction = api_get(
            "/predict-country-yield",
            {
                "entity": country,
                "forecast_year": next_year
            }
        )

        assert prediction["status"] == "success", (
            f"Prediction failed for {country}"
        )

        assert prediction["entity"] == country
        assert prediction["forecast_year"] == next_year

        predicted_yield = prediction[
            "predicted_yield_tonnes_per_hectare"
        ]

        assert isinstance(predicted_yield, (int, float))
        assert predicted_yield > 0

        print(
            f"\n{country}: "
            f"{next_year} prediction = "
            f"{predicted_yield} tonnes/hectare"
        )
