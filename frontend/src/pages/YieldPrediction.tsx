
import { useEffect, useState } from "react";
import { api } from "../lib/api";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// ======================================================
// INDIA MODEL INTERFACES
// ======================================================

interface ModelInfo {
  model?: string;
  training_start_year?: number;
  training_end_year?: number;
  target_unit?: string;
  evaluation_mae?: number;
  evaluation_rmse?: number;
  baseline_mae?: number;
  baseline_outperformed?: boolean;
  scope?: string;
}

interface Prediction {
  forecast_year?: number;
  predicted_yield_tonnes_per_hectare?: number;
  latest_actual_year?: number;
  latest_actual_yield_tonnes_per_hectare?: number;
  scope?: string;
  method?: string;
  experimental?: boolean;
  warning?: string;
}

interface HistoricalRecord {
  year: number;
  yield_tonnes_per_hectare: number;
}

interface HistoricalResponse {
  records: HistoricalRecord[];
  average_yield: number;
  highest_yield: {
    year: number;
    value: number;
  };
  lowest_yield: {
    year: number;
    value: number;
  };
}

interface ChartRecord {
  year: number;
  actualYield: number | null;
  predictedYield: number | null;
}

// ======================================================
// COUNTRY / REGION MODEL INTERFACES
// ======================================================

interface CountryHistoryResponse {
  status: string;
  entity: string;
  crop: string;
  unit: string;
  record_count: number;
  latest_observed_year: number;
  latest_observed_yield: number;
  average_yield: number;
  highest_yield: {
    year: number;
    value: number;
  };
  lowest_yield: {
    year: number;
    value: number;
  };
  records: HistoricalRecord[];
}

interface CountryPrediction {
  status?: string;
  entity?: string;
  crop?: string;
  forecast_year?: number;
  predicted_yield_tonnes_per_hectare?: number;
  latest_observed_year?: number;
  latest_observed_yield_tonnes_per_hectare?: number;
  previous_three_observations_average?: number;
  model?: string;
  prediction_scope?: string;
  forecast_method?: string;
  is_experimental?: boolean;
  warning?: string;
}

// IMPORTANT: These field names match the actual backend API response.
interface CountryModelInfo {
  status?: string;
  model?: string;
  training_records?: number;
  countries?: number;
  training_year_start?: number;
  training_year_end?: number;
  features?: string[];
  evaluation?: {
    test_mae?: number;
    test_rmse?: number;
    test_r2?: number;
    baseline_mae?: number;
    baseline_rmse?: number;
    baseline_r2?: number;
  };
  evaluation_method?: string;
  prediction_scope?: string;
  forecast_type?: string;
  unit?: string;
  is_experimental?: boolean;
}

interface CountryChartRecord {
  year: number;
  actualYield: number | null;
  predictedYield: number | null;
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function YieldPrediction() {
  // ---------------- INDIA STATES ----------------

  const [year, setYear] = useState(2025);

  const [modelInfo, setModelInfo] =
    useState<ModelInfo | null>(null);

  const [prediction, setPrediction] =
    useState<Prediction | null>(null);

  const [historicalData, setHistoricalData] =
    useState<HistoricalResponse | null>(null);

  const [chartData, setChartData] =
    useState<ChartRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [chartLoading, setChartLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartError, setChartError] = useState("");

  // ---------------- COUNTRY STATES ----------------

  const [countries, setCountries] = useState<string[]>([]);
  const [selectedEntity, setSelectedEntity] = useState("India");

  const [countryHistory, setCountryHistory] =
    useState<CountryHistoryResponse | null>(null);

  const [countryPrediction, setCountryPrediction] =
    useState<CountryPrediction | null>(null);

  const [countryModelInfo, setCountryModelInfo] =
    useState<CountryModelInfo | null>(null);

  const [countryChartData, setCountryChartData] =
    useState<CountryChartRecord[]>([]);

  const [countryLoading, setCountryLoading] = useState(true);
  const [countryError, setCountryError] = useState("");

  // ======================================================
  // LOAD INDIA DASHBOARD
  // ======================================================

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setChartLoading(true);
        setChartError("");

        const [modelResponse, historyResponse] =
          await Promise.all([
            api.get("/yield/model-info"),
            api.get("/yield/historical-data", {
              params: {
                start_year: 1961,
                end_year: 2024,
              },
            }),
          ]);

        setModelInfo(modelResponse.data);
        setHistoricalData(historyResponse.data);

        const historicalRecords: HistoricalRecord[] =
          historyResponse.data.records;

        const forecastYears = [
          2025, 2026, 2027, 2028, 2029, 2030,
        ];

        const forecastResponses = await Promise.all(
          forecastYears.map((forecastYear) =>
            api.get("/yield/predict-next-year", {
              params: { year: forecastYear },
            })
          )
        );

        const lastActual =
          historicalRecords[historicalRecords.length - 1];

        const chartRecords: ChartRecord[] =
          historicalRecords.map((record) => ({
            year: record.year,
            actualYield: record.yield_tonnes_per_hectare,
            predictedYield: null,
          }));

        if (lastActual && chartRecords.length > 0) {
          chartRecords[chartRecords.length - 1].predictedYield =
            lastActual.yield_tonnes_per_hectare;
        }

        forecastResponses.forEach((response) => {
          const result = response.data;

          chartRecords.push({
            year: result.forecast_year,
            actualYield: null,
            predictedYield:
              result.predicted_yield_tonnes_per_hectare,
          });
        });

        setChartData(chartRecords);
      } catch (err: any) {
        setChartError(
          err.response?.data?.detail ||
            "Unable to load historical and forecast data."
        );
      } finally {
        setChartLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // ======================================================
  // INDIA PREDICTION
  // ======================================================

  const generatePrediction = async () => {
    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const response = await api.get(
        "/yield/predict-next-year",
        {
          params: { year },
        }
      );

      setPrediction(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to generate yield prediction."
      );
    } finally {
      setLoading(false);
    }
  };

  const percentageChange =
    prediction?.predicted_yield_tonnes_per_hectare != null &&
    prediction.latest_actual_yield_tonnes_per_hectare != null &&
    prediction.latest_actual_yield_tonnes_per_hectare !== 0
      ? (
          (
            prediction.predicted_yield_tonnes_per_hectare -
            prediction.latest_actual_yield_tonnes_per_hectare
          ) /
          prediction.latest_actual_yield_tonnes_per_hectare
        ) * 100
      : null;

  // ======================================================
  // LOAD COUNTRY LIST AND MODEL INFORMATION
  // ======================================================

  useEffect(() => {
    const loadCountryData = async () => {
      try {
        const [countriesResponse, modelResponse] =
          await Promise.all([
            api.get("/yield/countries"),
            api.get("/yield/country-model-info"),
          ]);

        const responseData = countriesResponse.data;

        const entityList: string[] = Array.isArray(responseData)
          ? responseData
          : responseData.countries ??
            responseData.entities ??
            responseData.data ??
            [];

        setCountries(
          entityList
            .filter(
              (item: unknown): item is string =>
                typeof item === "string"
            )
            .sort((a, b) => a.localeCompare(b))
        );

        setCountryModelInfo(modelResponse.data);
      } catch (err: any) {
        setCountryError(
          err.response?.data?.detail ||
            "Unable to load Country / Region information."
        );
      }
    };

    loadCountryData();
  }, []);

  // ======================================================
  // LOAD SELECTED COUNTRY HISTORY AND PREDICTION
  // ======================================================

  useEffect(() => {
    if (!selectedEntity) return;

    let cancelled = false;

    const loadSelectedEntity = async () => {
      setCountryLoading(true);
      setCountryError("");
      setCountryHistory(null);
      setCountryPrediction(null);
      setCountryChartData([]);

      try {
        const historyResponse = await api.get(
          "/yield/country-history",
          {
            params: {
              entity: selectedEntity,
            },
          }
        );

        if (cancelled) return;

        const history: CountryHistoryResponse =
          historyResponse.data;

        setCountryHistory(history);

        if (!history.records || history.records.length === 0) {
          setCountryError(
            "No historical wheat yield records are available for this selection."
          );
          return;
        }

        const nextYear = history.latest_observed_year + 1;

        const predictionResponse = await api.get(
          "/yield/predict-country-yield",
          {
            params: {
              entity: selectedEntity,
              forecast_year: nextYear,
            },
          }
        );

        if (cancelled) return;

        const predicted: CountryPrediction =
          predictionResponse.data;

        setCountryPrediction(predicted);

        const chartRecords: CountryChartRecord[] =
          history.records.map((record) => ({
            year: record.year,
            actualYield: record.yield_tonnes_per_hectare,
            predictedYield: null,
          }));

        const lastRecord =
          history.records[history.records.length - 1];

        if (lastRecord && chartRecords.length > 0) {
          chartRecords[chartRecords.length - 1].predictedYield =
            lastRecord.yield_tonnes_per_hectare;
        }

        chartRecords.push({
          year: predicted.forecast_year ?? nextYear,
          actualYield: null,
          predictedYield:
            predicted.predicted_yield_tonnes_per_hectare ?? null,
        });

        setCountryChartData(chartRecords);
      } catch (err: any) {
        if (cancelled) return;

        setCountryError(
          err.response?.data?.detail ||
            "Unable to load historical data or generate prediction."
        );
      } finally {
        if (!cancelled) {
          setCountryLoading(false);
        }
      }
    };

    loadSelectedEntity();

    return () => {
      cancelled = true;
    };
  }, [selectedEntity]);

  // ======================================================
  // COUNTRY MODEL METRICS
  // CORRECTED TO MATCH BACKEND JSON
  // ======================================================

  const evaluation = countryModelInfo?.evaluation;

  const countryMAE = evaluation?.test_mae;
  const countryRMSE = evaluation?.test_rmse;
  const countryR2 = evaluation?.test_r2;

  const countryBaselineMAE = evaluation?.baseline_mae;
  const countryBaselineRMSE = evaluation?.baseline_rmse;
  const countryBaselineR2 = evaluation?.baseline_r2;

  // ======================================================
  // UI
  // ======================================================

  return (
    <div className="space-y-8 p-6">

      {/* PAGE HEADING */}

      <div>
        <h1 className="text-2xl font-bold">
          Crop Yield Prediction
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Historical wheat yield analysis and machine learning-based
          yield prediction.
        </p>
      </div>

      {/* ================================================== */}
      {/* INDIA LEVEL PREDICTION */}
      {/* ================================================== */}

      <div className="space-y-6">

        <div>
          <h2 className="text-xl font-semibold">
            India-Level Wheat Yield Prediction
          </h2>

          <p className="text-sm text-gray-500">
            Historical observations and experimental national-level
            forecasting for India.
          </p>
        </div>

        {/* INDIA SUMMARY CARDS */}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Average Historical Yield
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              {historicalData?.average_yield?.toFixed(3) ?? "—"}
            </h2>

            <p className="text-xs text-gray-500">
              Tonnes per hectare
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Latest Actual Yield
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              {historicalData?.records?.length
                ? historicalData.records[
                    historicalData.records.length - 1
                  ].yield_tonnes_per_hectare.toFixed(3)
                : "—"}
            </h2>

            <p className="text-xs text-gray-500">
              Latest historical observation
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Forecasted Yield
            </p>

            <h2 className="mt-2 text-2xl font-bold text-green-700">
              {prediction?.predicted_yield_tonnes_per_hectare?.toFixed(3) ??
                "—"}
            </h2>

            <p className="text-xs text-gray-500">
              Tonnes per hectare
            </p>
          </div>

        </div>

        {/* INDIA CHART */}

        <div className="rounded-xl border bg-white p-6">

          <div className="mb-5">
            <h2 className="text-lg font-semibold">
              India: Actual vs Predicted Wheat Yield
            </h2>

            <p className="text-sm text-gray-500">
              Historical observations (1961–2024) and experimental
              forecasts (2025–2030).
            </p>
          </div>

          {chartLoading ? (
            <p className="py-16 text-center text-gray-500">
              Loading yield trend data...
            </p>
          ) : chartError ? (
            <p className="rounded-lg bg-red-50 p-4 text-red-700">
              {chartError}
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={380}>
              <LineChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 20,
                  left: 10,
                  bottom: 10,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 11 }}
                  interval={5}
                />

                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11 }}
                  label={{
                    value: "Tonnes per hectare",
                    angle: -90,
                    position: "insideLeft",
                  }}
                />

                <Tooltip
                  formatter={(value) =>
                    value == null
                      ? "N/A"
                      : `${Number(value).toFixed(3)} tonnes/ha`
                  }
                  labelFormatter={(label) => `Year: ${label}`}
                />

                <Legend />

                <Line
                  type="monotone"
                  dataKey="actualYield"
                  name="Actual Yield"
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />

                <Line
                  type="monotone"
                  dataKey="predictedYield"
                  name="Predicted Yield"
                  stroke="#2563EB"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}

          <p className="mt-3 text-xs text-gray-500">
            Forecast values are experimental predictions, not verified
            outcomes.
          </p>

        </div>

        {/* INDIA PREDICTION FORM */}

        <div className="rounded-xl border bg-white p-6">

          <h2 className="mb-4 text-lg font-semibold">
            Generate India-Level Yield Prediction
          </h2>

          <label className="mb-2 block text-sm font-medium">
            Select forecast year
          </label>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full max-w-xs rounded-lg border p-3"
          >
            {[2025, 2026, 2027, 2028, 2029, 2030].map(
              (item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              )
            )}
          </select>

          <div className="mt-4">
            <button
              onClick={generatePrediction}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading
                ? "Generating..."
                : "Generate Yield Prediction"}
            </button>
          </div>

        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {/* INDIA PREDICTION RESULT */}

        {prediction && (
          <div className="rounded-xl border bg-white p-6">

            <h2 className="text-lg font-semibold">
              India Prediction for {prediction.forecast_year}
            </h2>

            <p className="mt-3 text-4xl font-bold text-green-700">
              {prediction.predicted_yield_tonnes_per_hectare?.toFixed(3) ??
                "N/A"}
            </p>

            <p className="text-sm text-gray-500">
              Tonnes per hectare
            </p>

            <div className="mt-5 space-y-2 text-sm">

              <p>
                <strong>Latest actual year:</strong>{" "}
                {prediction.latest_actual_year ?? "N/A"}
              </p>

              <p>
                <strong>Latest actual yield:</strong>{" "}
                {prediction.latest_actual_yield_tonnes_per_hectare?.toFixed(3) ??
                  "N/A"}
              </p>

              <p>
                <strong>Scope:</strong>{" "}
                {prediction.scope ?? "India-level wheat forecast"}
              </p>

              <p>
                <strong>Method:</strong>{" "}
                {prediction.method ?? "N/A"}
              </p>

              <p>
                <strong>Experimental:</strong>{" "}
                {prediction.experimental ? "Yes" : "Not specified"}
              </p>

              {percentageChange !== null && (
                <p>
                  <strong>Change from latest actual:</strong>{" "}
                  {percentageChange >= 0 ? "+" : ""}
                  {percentageChange.toFixed(2)}%
                </p>
              )}

            </div>

            {prediction.warning && (
              <p className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                {prediction.warning}
              </p>
            )}

          </div>
        )}

        {/* INDIA MODEL INFORMATION */}

        <div className="rounded-xl border bg-white p-6">

          <h2 className="mb-4 text-lg font-semibold">
            India Model Information
          </h2>

          {modelInfo ? (
            <div className="grid gap-3 sm:grid-cols-2">

              <p>
                Model: <strong>{modelInfo.model ?? "N/A"}</strong>
              </p>

              <p>
                Training:{" "}
                <strong>
                  {modelInfo.training_start_year ?? "N/A"}–
                  {modelInfo.training_end_year ?? "N/A"}
                </strong>
              </p>

              <p>
                Evaluation MAE:{" "}
                <strong>
                  {modelInfo.evaluation_mae?.toFixed(4) ?? "N/A"}
                </strong>
              </p>

              <p>
                Evaluation RMSE:{" "}
                <strong>
                  {modelInfo.evaluation_rmse?.toFixed(4) ?? "N/A"}
                </strong>
              </p>

              <p>
                Baseline MAE:{" "}
                <strong>
                  {modelInfo.baseline_mae?.toFixed(4) ?? "N/A"}
                </strong>
              </p>

              <p>
                Baseline comparison:{" "}
                <strong>
                  {modelInfo.baseline_outperformed === true
                    ? "Model beats baseline"
                    : modelInfo.baseline_outperformed === false
                      ? "Model does not beat baseline"
                      : "Unavailable"}
                </strong>
              </p>

            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Loading model information...
            </p>
          )}

          <p className="mt-4 text-xs text-gray-500">
            This model uses historical country-level wheat yield data
            for India. It does not estimate individual farm or field yield.
          </p>

        </div>

      </div>

      {/* ================================================== */}
      {/* COUNTRY / REGION LEVEL PREDICTION */}
      {/* ================================================== */}

      <div className="space-y-6 border-t pt-8">

        <div>
          <h2 className="text-xl font-semibold">
            Country / Region-Level Wheat Yield Prediction
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Select a country or region to analyze historical wheat yield
            and generate an experimental next-year prediction.
          </p>
        </div>

        {/* COUNTRY SELECTOR */}

        <div className="rounded-xl border bg-white p-6">

          <label className="mb-2 block text-sm font-medium">
            Select Country / Region
          </label>

          <select
            value={selectedEntity}
            onChange={(e) => setSelectedEntity(e.target.value)}
            disabled={countries.length === 0}
            className="w-full max-w-md rounded-lg border p-3 disabled:bg-gray-100"
          >
            {countries.length === 0 ? (
              <option value="India">
                Loading Country / Region list...
              </option>
            ) : (
              countries.map((entity) => (
                <option key={entity} value={entity}>
                  {entity}
                </option>
              ))
            )}
          </select>

          <p className="mt-2 text-xs text-gray-500">
            Available entities: {countries.length || "Loading..."}
          </p>

        </div>

        {/* COUNTRY LOADING */}

        {countryLoading && (
          <div className="rounded-xl border bg-white p-8 text-center">
            <p className="text-gray-500">
              Loading historical data and generating prediction for{" "}
              {selectedEntity}...
            </p>
          </div>
        )}

        {/* COUNTRY ERROR */}

        {countryError && !countryLoading && (
          <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {countryError}
          </div>
        )}

        {/* COUNTRY RESULTS */}

        {!countryLoading && countryHistory && (
          <div className="space-y-6">

            {/* COUNTRY SUMMARY CARDS */}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              <div className="rounded-xl border bg-white p-5">
                <p className="text-sm text-gray-500">
                  Average Historical Yield
                </p>

                <h3 className="mt-2 text-2xl font-bold">
                  {countryHistory.average_yield?.toFixed(3) ?? "N/A"}
                </h3>

                <p className="text-xs text-gray-500">
                  Tonnes per hectare
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-sm text-gray-500">
                  Latest Actual Yield
                </p>

                <h3 className="mt-2 text-2xl font-bold">
                  {countryHistory.latest_observed_yield?.toFixed(3) ??
                    "N/A"}
                </h3>

                <p className="text-xs text-gray-500">
                  Year: {countryHistory.latest_observed_year}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-sm text-gray-500">
                  Predicted Next-Year Yield
                </p>

                <h3 className="mt-2 text-2xl font-bold text-green-700">
                  {countryPrediction?.predicted_yield_tonnes_per_hectare?.toFixed(3) ??
                    "N/A"}
                </h3>

                <p className="text-xs text-gray-500">
                  Forecast year:{" "}
                  {countryPrediction?.forecast_year ??
                    countryHistory.latest_observed_year + 1}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-sm text-gray-500">
                  Historical Records
                </p>

                <h3 className="mt-2 text-2xl font-bold">
                  {countryHistory.record_count}
                </h3>

                <p className="text-xs text-gray-500">
                  Available observations
                </p>
              </div>

            </div>

            {/* COUNTRY CHART */}

            <div className="rounded-xl border bg-white p-6">

              <div className="mb-5">
                <h2 className="text-lg font-semibold">
                  {selectedEntity}: Actual vs Predicted Wheat Yield
                </h2>

                <p className="text-sm text-gray-500">
                  Historical observations and one-step-ahead prediction.
                </p>
              </div>

              <ResponsiveContainer width="100%" height={380}>
                <LineChart
                  data={countryChartData}
                  margin={{
                    top: 10,
                    right: 20,
                    left: 10,
                    bottom: 10,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 11 }}
                    interval="preserveStartEnd"
                  />

                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11 }}
                    label={{
                      value: "Tonnes per hectare",
                      angle: -90,
                      position: "insideLeft",
                    }}
                  />

                  <Tooltip
                    formatter={(value) =>
                      value == null
                        ? "N/A"
                        : `${Number(value).toFixed(3)} tonnes/ha`
                    }
                    labelFormatter={(label) => `Year: ${label}`}
                  />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="actualYield"
                    name="Actual Historical Yield"
                    stroke="#16A34A"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />

                  <Line
                    type="monotone"
                    dataKey="predictedYield"
                    name="Predicted Yield"
                    stroke="#2563EB"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                    connectNulls={false}
                  />

                </LineChart>
              </ResponsiveContainer>

              <p className="mt-3 text-xs text-gray-500">
                The predicted series starts at the latest observed value
                and shows the next-year forecast. The predicted value is
                experimental and is not an observed result.
              </p>

            </div>

            {/* COUNTRY PREDICTION RESULT */}

            {countryPrediction && (
              <div className="rounded-xl border bg-white p-6">

                <h2 className="text-lg font-semibold">
                  {selectedEntity} - Yield Prediction
                </h2>

                <p className="mt-3 text-4xl font-bold text-green-700">
                  {countryPrediction.predicted_yield_tonnes_per_hectare?.toFixed(3) ??
                    "N/A"}
                </p>

                <p className="text-sm text-gray-500">
                  Tonnes per hectare
                </p>

                <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">

                  <p>
                    <strong>Country / Region:</strong>{" "}
                    {countryPrediction.entity ?? selectedEntity}
                  </p>

                  <p>
                    <strong>Forecast year:</strong>{" "}
                    {countryPrediction.forecast_year ?? "N/A"}
                  </p>

                  <p>
                    <strong>Latest observed year:</strong>{" "}
                    {countryPrediction.latest_observed_year ?? "N/A"}
                  </p>

                  <p>
                    <strong>Latest observed yield:</strong>{" "}
                    {countryPrediction.latest_observed_yield_tonnes_per_hectare?.toFixed(3) ??
                      "N/A"}
                  </p>

                  <p>
                    <strong>Previous three observations average:</strong>{" "}
                    {countryPrediction.previous_three_observations_average?.toFixed(3) ??
                      "N/A"}
                  </p>

                  <p>
                    <strong>Model:</strong>{" "}
                    {countryPrediction.model ?? "N/A"}
                  </p>

                  <p>
                    <strong>Forecast method:</strong>{" "}
                    {countryPrediction.forecast_method ?? "N/A"}
                  </p>

                  <p>
                    <strong>Experimental:</strong>{" "}
                    {countryPrediction.is_experimental ? "Yes" : "Not specified"}
                  </p>

                </div>

                {countryPrediction.warning && (
                  <div className="mt-5 rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">
                    <strong>Important:</strong>{" "}
                    {countryPrediction.warning}
                  </div>
                )}

              </div>
            )}

            {/* COUNTRY MODEL PERFORMANCE */}

            <div className="rounded-xl border bg-white p-6">

              <h2 className="mb-2 text-lg font-semibold">
                Country-Level Model Performance
              </h2>

              <p className="mb-5 text-sm text-gray-500">
                Evaluation metrics from the historical model's test data.
              </p>

              {countryModelInfo ? (
                <div className="space-y-5">

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        MAE
                      </p>

                      <h3 className="mt-2 text-xl font-bold">
                        {countryMAE != null
                          ? countryMAE.toFixed(4)
                          : "N/A"}
                      </h3>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        RMSE
                      </p>

                      <h3 className="mt-2 text-xl font-bold">
                        {countryRMSE != null
                          ? countryRMSE.toFixed(4)
                          : "N/A"}
                      </h3>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        R² Score
                      </p>

                      <h3 className="mt-2 text-xl font-bold">
                        {countryR2 != null
                          ? countryR2.toFixed(4)
                          : "N/A"}
                      </h3>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-sm text-gray-500">
                        Training Records
                      </p>

                      <h3 className="mt-2 text-xl font-bold">
                        {countryModelInfo.training_records?.toLocaleString() ??
                          "N/A"}
                      </h3>
                    </div>

                  </div>

                  <div className="grid gap-3 text-sm sm:grid-cols-2">

                    <p>
                      <strong>Model:</strong>{" "}
                      {countryModelInfo.model ?? "N/A"}
                    </p>

                    <p>
                      <strong>Entities in dataset:</strong>{" "}
                      {countryModelInfo.countries ?? "N/A"}
                    </p>

                    <p>
                      <strong>Training period:</strong>{" "}
                      {countryModelInfo.training_year_start ?? "N/A"}–
                      {countryModelInfo.training_year_end ?? "N/A"}
                    </p>

                    <p>
                      <strong>Baseline MAE:</strong>{" "}
                      {countryBaselineMAE != null
                        ? countryBaselineMAE.toFixed(4)
                        : "N/A"}
                    </p>

                    <p>
                      <strong>Baseline RMSE:</strong>{" "}
                      {countryBaselineRMSE != null
                        ? countryBaselineRMSE.toFixed(4)
                        : "N/A"}
                    </p>

                    <p>
                      <strong>Baseline R²:</strong>{" "}
                      {countryBaselineR2 != null
                        ? countryBaselineR2.toFixed(4)
                        : "N/A"}
                    </p>

                  </div>

                  <p className="text-xs text-gray-500">
                    Evaluation method:{" "}
                    {countryModelInfo.evaluation_method ?? "N/A"}
                  </p>

                  <p className="text-xs text-gray-500">
                    MAE and RMSE measure prediction error; lower values
                    generally indicate better performance. R² describes
                    how much variation is explained by the model.
                  </p>

                  {countryMAE != null &&
                    countryBaselineMAE != null &&
                    countryRMSE != null &&
                    countryBaselineRMSE != null &&
                    countryR2 != null &&
                    countryBaselineR2 != null && (
                      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800">
                        <strong>Baseline comparison:</strong>{" "}
                        {countryMAE < countryBaselineMAE &&
                        countryRMSE < countryBaselineRMSE &&
                        countryR2 > countryBaselineR2
                          ? "The Random Forest model outperforms the baseline on all three reported evaluation metrics."
                          : "The model and baseline results should be compared using the displayed evaluation metrics."}
                      </div>
                    )}

                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Loading country model performance information...
                </p>
              )}

            </div>

            {/* HISTORICAL STATISTICS */}

            <div className="rounded-xl border bg-white p-6">

              <h2 className="mb-4 text-lg font-semibold">
                Historical Yield Statistics
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <p className="text-sm text-gray-500">
                    Highest Historical Yield
                  </p>

                  <p className="mt-1 text-xl font-bold text-green-700">
                    {countryHistory.highest_yield?.value?.toFixed(3) ??
                      "N/A"}
                  </p>

                  <p className="text-xs text-gray-500">
                    Year: {countryHistory.highest_yield?.year ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Lowest Historical Yield
                  </p>

                  <p className="mt-1 text-xl font-bold text-red-600">
                    {countryHistory.lowest_yield?.value?.toFixed(3) ??
                      "N/A"}
                  </p>

                  <p className="text-xs text-gray-500">
                    Year: {countryHistory.lowest_yield?.year ?? "N/A"}
                  </p>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* DISCLAIMER */}

        <p className="text-xs text-gray-500">
          Note: Country / Region predictions use historical aggregate
          wheat yield observations. They are experimental, one-step-ahead
          estimates and must not be interpreted as individual farm or
          field-level yield predictions. Some selectable entities may
          represent regions or statistical aggregates rather than
          individual countries.
        </p>

      </div>

    </div>
  );
}
