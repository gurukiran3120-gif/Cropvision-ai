
import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Download,
  RefreshCw,
  Search,
  Leaf,
  Activity,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";

interface Inspection {
  id: number;
  image_name: string;
  image_path: string;
  crop_type: string;
  farmer_name: string;
  field_name: string;
  location: string;
  field_area_acres: number;
  sowing_date: string | null;
  soil_type: string | null;
  irrigation_method: string | null;
  brightness: number | null;
  green_coverage_percent: number | null;
  mean_red: number | null;
  mean_green: number | null;
  mean_blue: number | null;
  ml_model: string | null;
  anomaly_prediction: string | null;
  prediction_code: number | null;
  anomaly_score: number | null;
  yield_prediction_status: string | null;
  disease_detection_status: string | null;
  created_at: string | null;
}

interface HistoryResponse {
  status: string;
  total_records: number;
  returned_records: number;
  analyses: Inspection[];
}

// Format inspection date
function formatDate(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

// Identify unusual visual patterns
function isUnusual(record: Inspection) {
  const prediction = (record.anomaly_prediction || "").toLowerCase();

  return (
    record.prediction_code === -1 ||
    prediction.includes("anomal") ||
    prediction.includes("unusual") ||
    prediction.includes("outlier")
  );
}

export default function Reports() {
  const [records, setRecords] = useState<Inspection[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCrop, setSelectedCrop] = useState("All");

  // Fetch inspection records
  async function loadReports() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<HistoryResponse>("/history/", {
        params: {
          skip: 0,
          limit: 100,
        },
      });

      setRecords(response.data.analyses || []);
      setTotalRecords(response.data.total_records || 0);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load inspection reports."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  // Crop filter options
  const cropOptions = useMemo(
    () => [...new Set(records.map((record) => record.crop_type))],
    [records]
  );

  // Search and filter records
  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch =
        record.farmer_name?.toLowerCase().includes(query) ||
        record.field_name?.toLowerCase().includes(query) ||
        record.location?.toLowerCase().includes(query) ||
        String(record.id).includes(query);

      const matchesCrop =
        selectedCrop === "All" || record.crop_type === selectedCrop;

      return matchesSearch && matchesCrop;
    });
  }, [records, search, selectedCrop]);

  // Summary calculations
  const anomalyCount = records.filter(isUnusual).length;
  const normalCount = records.length - anomalyCount;

  const validGreenRecords = records.filter(
    (record) => record.green_coverage_percent !== null &&
      record.green_coverage_percent !== undefined
  );

  const averageGreen = validGreenRecords.length
    ? validGreenRecords.reduce(
        (sum, record) =>
          sum + (record.green_coverage_percent || 0),
        0
      ) / validGreenRecords.length
    : 0;

  // Browser PDF export
  function exportPDF() {
    window.print();
  }

  return (
    <div className="page-stack space-y-6">
      <PageHeader
        eyebrow="REPORTING / INSPECTION RECORDS"
        title="CropVision Reports"
        description="Generate inspection summaries and review saved crop image analysis records."
        action={
          <span className="demo-pill">
            <FileText size={14} className="mr-1 inline" />
            REPORT CENTRE
          </span>
        }
      />

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-gray-500">
          Reports are generated from saved database inspections.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadReports}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={exportPDF}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
          >
            <Download size={16} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Print heading */}
      <div className="hidden print:block">
        <h1 className="text-2xl font-bold">CropVision AI</h1>
        <h2 className="mt-1 text-lg font-semibold">
          Crop Inspection Report
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Generated on {new Date().toLocaleString()}
        </p>
        <hr className="my-4" />
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <Info size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total inspections</p>
            <FileText className="text-blue-600" size={21} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {loading ? "—" : totalRecords}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Total database records
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Normal visual patterns</p>
            <CheckCircle2 className="text-green-700" size={21} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {loading ? "—" : normalCount}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Not flagged as unusual
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Unusual patterns</p>
            <AlertTriangle className="text-amber-600" size={21} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {loading ? "—" : anomalyCount}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Flagged for visual review
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Average green coverage</p>
            <Leaf className="text-green-700" size={21} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {loading ? "—" : `${averageGreen.toFixed(2)}%`}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Across records with measurements
          </p>
        </div>
      </div>

      {/* Filters */}
      <section className="rounded-xl border bg-white p-5 shadow-sm print:hidden">
        <div className="mb-4">
          <h3 className="font-semibold text-gray-900">
            Inspection report filters
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Search by farmer, field, location or inspection ID.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search inspections..."
              className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-green-600"
            />
          </div>

          <select
            value={selectedCrop}
            onChange={(event) => setSelectedCrop(event.target.value)}
            className="rounded-lg border bg-white px-3 py-2.5 text-sm"
          >
            <option value="All">All crop types</option>
            {cropOptions.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Inspection table */}
      <section className="rounded-xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h3 className="font-semibold text-gray-900">
              Inspection records
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Showing {filteredRecords.length} of {totalRecords} total records
            </p>
          </div>
          <Activity className="text-gray-400" size={21} />
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading reports...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <FileText
              size={32}
              className="mx-auto mb-3 text-gray-400"
            />
            <h3 className="font-semibold text-gray-800">
              No inspection records found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Complete an image inspection to generate a report.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Inspection ID</th>
                  <th className="px-5 py-3 font-medium">Farmer / Field</th>
                  <th className="px-5 py-3 font-medium">Crop</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Green coverage</th>
                  <th className="px-5 py-3 font-medium">Visual result</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredRecords.map((record) => {
                  const unusual = isUnusual(record);

                  return (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-semibold">
                        #{record.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900">
                          {record.farmer_name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {record.field_name}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {record.crop_type}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-gray-600">
                          <MapPin size={13} />
                          {record.location}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {record.green_coverage_percent !== null
                          ? `${record.green_coverage_percent}%`
                          : "N/A"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            unusual
                              ? "bg-amber-50 text-amber-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {unusual ? "Unusual pattern" : "Normal pattern"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-gray-500">
                        {formatDate(record.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Detailed inspection summaries */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Detailed inspection summaries
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Field metadata and available visual measurements.
          </p>
        </div>

        {filteredRecords.map((record) => (
          <div
            key={record.id}
            className="rounded-xl border bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div>
                <h4 className="font-semibold text-gray-900">
                  Inspection #{record.id} — {record.crop_type}
                </h4>
                <p className="mt-1 text-xs text-gray-500">
                  {formatDate(record.created_at)}
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  isUnusual(record)
                    ? "bg-amber-50 text-amber-700"
                    : "bg-green-50 text-green-700"
                }`}
              >
                {isUnusual(record)
                  ? "Flagged for review"
                  : "No unusual pattern flagged"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-gray-500">Farmer</p>
                <p className="mt-1 text-sm font-medium">
                  {record.farmer_name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Field</p>
                <p className="mt-1 text-sm font-medium">
                  {record.field_name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Location</p>
                <p className="mt-1 text-sm font-medium">
                  {record.location}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Field area</p>
                <p className="mt-1 text-sm font-medium">
                  {record.field_area_acres} acres
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Sowing date</p>
                <p className="mt-1 text-sm font-medium">
                  {record.sowing_date || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Soil type</p>
                <p className="mt-1 text-sm font-medium">
                  {record.soil_type || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Irrigation</p>
                <p className="mt-1 text-sm font-medium">
                  {record.irrigation_method || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Image</p>
                <p className="mt-1 break-all text-sm font-medium">
                  {record.image_name}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg bg-gray-50 p-4">
              <h5 className="mb-3 text-sm font-semibold text-gray-800">
                Available visual measurements
              </h5>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-gray-500">Green coverage</p>
                  <p className="mt-1 font-semibold">
                    {record.green_coverage_percent ?? "N/A"}
                    {record.green_coverage_percent !== null ? "%" : ""}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Brightness</p>
                  <p className="mt-1 font-semibold">
                    {record.brightness ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">ML model</p>
                  <p className="mt-1 font-semibold">
                    {record.ml_model || "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Anomaly score</p>
                  <p className="mt-1 font-semibold">
                    {record.anomaly_score ?? "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-5 text-xs text-gray-500">
              <span>
                Yield prediction: {record.yield_prediction_status || "N/A"}
              </span>
              <span>
                Disease detection: {record.disease_detection_status || "N/A"}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* Report accuracy note */}
      <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 print:hidden">
        <Info className="mt-0.5 shrink-0 text-blue-700" size={19} />
        <div>
          <h4 className="text-sm font-semibold text-blue-900">
            Report accuracy note
          </h4>
          <p className="mt-1 text-sm text-blue-800">
            Reports display measurements stored in the inspection database.
            Yellow and brown coverage are not included because the current
            history API does not return those fields. An unusual visual
            pattern is not a confirmed crop disease or yield loss.
          </p>
        </div>
      </div>
    </div>
  );
}
