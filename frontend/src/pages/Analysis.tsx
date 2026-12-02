
import { useState } from "react";
import { api, type WheatAnalysisResult } from "../lib/api";

export default function Analysis() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WheatAnalysisResult | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    farmer_name: "",
    field_name: "",
    location: "",
    field_area_acres: "1",
    crop_type: "Wheat",
    sowing_date: "",
    soil_type: "",
    irrigation_method: "",
    growth_stage: "",
    crop_health: "",
    plant_density: "",
  });

  const updateField = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a crop image.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();

    formData.append("file", file);

    Object.entries(form).forEach(([key, value]) => {
      if (value.trim() !== "") {
        formData.append(key, value);
      }
    });

    try {
      const response = await api.post<WheatAnalysisResult>(
        "/images/detect-outliers",
        formData
      );

      setResult(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to analyse crop image."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100";

  const labelClass =
    "mb-1 block text-sm font-medium text-gray-700";

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Crop Image Analysis
          </h1>
          <p className="mt-2 text-gray-500">
            Upload crop photographs and analyse visual features
            using CropVision AI.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* IMAGE UPLOAD */}

          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              1. Upload Crop Image
            </h2>

            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
                setError("");
              }}
              className={inputClass}
            />

            {file && (
              <p className="mt-2 text-sm text-green-700">
                Selected image: {file.name}
              </p>
            )}
          </section>

          {/* FARMER DETAILS */}

          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              2. Farmer and Field Details
            </h2>

            <div className="grid gap-4 md:grid-cols-2">

              <div>
                <label className={labelClass}>Farmer Name</label>
                <input
                  name="farmer_name"
                  value={form.farmer_name}
                  onChange={updateField}
                  className={inputClass}
                  placeholder="Enter farmer name"
                />
              </div>

              <div>
                <label className={labelClass}>Field Name</label>
                <input
                  name="field_name"
                  value={form.field_name}
                  onChange={updateField}
                  className={inputClass}
                  placeholder="Enter field name"
                />
              </div>

              <div>
                <label className={labelClass}>Location</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={updateField}
                  className={inputClass}
                  placeholder="Enter field location"
                />
              </div>

              <div>
                <label className={labelClass}>Field Area (Acres)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="field_area_acres"
                  value={form.field_area_acres}
                  onChange={updateField}
                  className={inputClass}
                />
              </div>

            </div>
          </section>

          {/* CROP DETAILS */}

          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              3. Crop Information
            </h2>

            <div className="grid gap-4 md:grid-cols-2">

              <div>
                <label className={labelClass}>Crop Type</label>
                <select
                  name="crop_type"
                  value={form.crop_type}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="Wheat">Wheat</option>
                  <option value="Rice">Rice</option>
                  <option value="Maize">Maize</option>
                  <option value="Cotton">Cotton</option>
                  <option value="Sugarcane">Sugarcane</option>
                  <option value="Other">Other</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Current anomaly detection model supports Wheat only.
                </p>
              </div>

              <div>
                <label className={labelClass}>Sowing Date</label>
                <input
                  type="date"
                  name="sowing_date"
                  value={form.sowing_date}
                  onChange={updateField}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Soil Type</label>
                <select
                  name="soil_type"
                  value={form.soil_type}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="">Select soil type</option>
                  <option value="Black Soil">Black Soil</option>
                  <option value="Red Soil">Red Soil</option>
                  <option value="Alluvial Soil">Alluvial Soil</option>
                  <option value="Sandy Soil">Sandy Soil</option>
                  <option value="Clay Soil">Clay Soil</option>
                  <option value="Loamy Soil">Loamy Soil</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Irrigation Method</label>
                <select
                  name="irrigation_method"
                  value={form.irrigation_method}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="">Select irrigation method</option>
                  <option value="Drip">Drip</option>
                  <option value="Sprinkler">Sprinkler</option>
                  <option value="Flood">Flood</option>
                  <option value="Rainfed">Rainfed</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Growth Stage</label>
                <select
                  name="growth_stage"
                  value={form.growth_stage}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="">Select growth stage</option>
                  <option value="Germination">Germination</option>
                  <option value="Seedling">Seedling</option>
                  <option value="Vegetative">Vegetative</option>
                  <option value="Flowering">Flowering</option>
                  <option value="Maturity">Maturity</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Crop Health (Manual Observation)
                </label>
                <select
                  name="crop_health"
                  value={form.crop_health}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="">Select observation</option>
                  <option value="Good">Good</option>
                  <option value="Average">Average</option>
                  <option value="Poor">Poor</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Plant Density (Manual Observation)
                </label>
                <select
                  name="plant_density"
                  value={form.plant_density}
                  onChange={updateField}
                  className={inputClass}
                >
                  <option value="">Select plant density</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

            </div>
          </section>

          {/* SUBMIT */}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Analysing Crop Image..." : "Analyse Crop Image"}
          </button>

        </form>

        {/* ERROR */}

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* RESULTS */}

        {result && (
          <section className="mt-8 space-y-6 rounded-xl border bg-white p-6 shadow-sm">

            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Analysis Results
              </h2>
              <p className="mt-1 text-sm text-green-700">
                {result.message}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Inspection ID: {result.analysis_id}
              </p>
            </div>

            {result.visual_features && (
              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Extracted Image Features
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                  {[
                    ["Brightness", result.visual_features.brightness],
                    ["Green Coverage", `${result.visual_features.green_coverage_percent}%`],
                    ["Yellow Coverage", `${result.visual_features.yellow_coverage_percent ?? 0}%`],
                    ["Brown Coverage", `${result.visual_features.brown_coverage_percent ?? 0}%`],
                    ["Mean Red", result.visual_features.mean_red],
                    ["Mean Green", result.visual_features.mean_green],
                    ["Mean Blue", result.visual_features.mean_blue],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg bg-gray-50 p-4"
                    >
                      <p className="text-sm text-gray-500">
                        {label}
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900">
                        {value}
                      </p>
                    </div>
                  ))}

                </div>
              </div>
            )}

            {/* ML RESULT */}

            {result.ml_analysis && (
              <div className="rounded-lg border p-5">
                <h3 className="mb-2 font-semibold text-gray-800">
                  Isolation Forest Analysis
                </h3>

                <p className="font-semibold text-green-700">
                  {result.ml_analysis.status}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {result.ml_analysis.message}
                </p>

                <p className="mt-2 text-sm text-gray-600">
                  Prediction Code:{" "}
                  {result.ml_analysis.prediction_code ?? "Unavailable"}
                </p>

                <p className="text-sm text-gray-600">
                  Anomaly Score:{" "}
                  {result.ml_analysis.anomaly_score ?? "Unavailable"}
                </p>
              </div>
            )}

            {/* STATUS */}

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg bg-green-50 p-4">
                <p className="text-sm text-gray-600">
                  Database Status
                </p>
                <p className="font-semibold text-green-700">
                  {result.database_status}
                </p>
              </div>

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-600">
                  Image
                </p>
                <p className="font-semibold text-gray-800">
                  {result.image_name}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Visual colour measurements and anomaly detection
              are not confirmed disease or crop-health diagnoses.
              Field-level yield prediction is not currently available.
            </div>

          </section>
        )}

      </div>
    </div>
  );
}
