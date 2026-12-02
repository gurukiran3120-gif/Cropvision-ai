
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  History as HistoryIcon,
  Search,
  Info,
  LoaderCircle,
  Eye,
  ArrowLeft,
  Image as ImageIcon,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";

interface AnalysisRecord {
  id: number;
  image_name: string;
  crop_type: string;
  farmer_name: string | null;
  field_name: string | null;
  location: string | null;
  field_area_acres: number | null;
  sowing_date: string | null;
  soil_type: string | null;
  irrigation_method: string | null;
  brightness: number | null;
  green_coverage_percent: number | null;
  ml_model: string | null;
  anomaly_prediction: string | null;
  anomaly_score: number | null;
  created_at: string | null;
}

interface AnalysisDetail extends AnalysisRecord {
  image_path: string | null;
  mean_red: number | null;
  mean_green: number | null;
  mean_blue: number | null;
  prediction_code: number | null;
  yield_prediction_status: string;
  disease_detection_status: string;
}

interface HistoryResponse {
  status: string;
  total_records: number;
  returned_records: number;
  analyses: AnalysisRecord[];
}

export default function History() {
  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [selectedRecord, setSelectedRecord] =
    useState<AnalysisDetail | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<HistoryResponse>("/history/", {
        params: { skip: 0, limit: 100 },
      });

      setRecords(response.data.analyses || []);
      setTotal(response.data.total_records || 0);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to load analysis history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  async function viewDetails(id: number) {
    setDetailLoading(true);
    setError("");
    setImageError(false);

    try {
      const response = await api.get<{
        status: string;
        analysis: AnalysisDetail;
      }>(`/history/${id}`);

      setSelectedRecord(response.data.analysis);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to load analysis details."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  const filteredRecords = records.filter((record) => {
    const term = search.toLowerCase();

    return (
      record.image_name?.toLowerCase().includes(term) ||
      record.crop_type?.toLowerCase().includes(term) ||
      record.anomaly_prediction?.toLowerCase().includes(term) ||
      record.farmer_name?.toLowerCase().includes(term) ||
      record.field_name?.toLowerCase().includes(term) ||
      record.location?.toLowerCase().includes(term) ||
      record.soil_type?.toLowerCase().includes(term) ||
      record.irrigation_method?.toLowerCase().includes(term)
    );
  });

  function formatDate(date: string | null) {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? "Date unavailable"
      : parsed.toLocaleString();
  }

  function formatSowingDate(date: string | null) {
    if (!date) return "Not provided";

    const parsed = new Date(`${date}T00:00:00`);

    return Number.isNaN(parsed.getTime())
      ? "Not provided"
      : parsed.toLocaleDateString();
  }

  function getImageUrl(imagePath: string | null) {
    if (!imagePath) return null;

    const filename = imagePath.split(/[\\/]/).pop();

    if (!filename) return null;

    return `http://127.0.0.1:8000/uploads/crop_images/${encodeURIComponent(
      filename
    )}`;
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="INTELLIGENCE / RECORDS"
        title="Analysis History"
        description="Review previous crop image analyses, inspection details and machine learning results."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={fetchHistory}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="inline-message">
          <Info size={15} />
          {error}
        </div>
      )}

      {selectedRecord ? (
        <section className="panel">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              setSelectedRecord(null);
              setImageError(false);
            }}
          >
            <ArrowLeft size={16} />
            Back to History
          </button>

          <div className="panel-heading mt-4">
            <div>
              <h3>Analysis #{selectedRecord.id}</h3>
              <p>{selectedRecord.image_name}</p>
            </div>
            <HistoryIcon size={22} />
          </div>

          {/* Original Crop Image */}
          <div className="panel mt-4">
            <div className="flex items-center gap-2 mb-3">
              <ImageIcon size={20} />
              <h3>Original Crop Image</h3>
            </div>

            {selectedRecord.image_path && !imageError ? (
              <img
                src={getImageUrl(selectedRecord.image_path) || ""}
                alt="Uploaded crop"
                className="w-full max-w-2xl rounded-xl object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="py-8 text-center">
                <ImageIcon size={36} className="mx-auto mb-2" />
                <p className="muted">
                  {imageError
                    ? "Unable to load the crop image."
                    : "Image path is not available for this record."}
                </p>
              </div>
            )}
          </div>

          {/* Farmer and Field Information */}
          <div className="form-grid mt-4">
            <div className="panel">
              <b>Farmer Information</b>
              <p>Farmer: {selectedRecord.farmer_name || "Not provided"}</p>
              <p>Location: {selectedRecord.location || "Not provided"}</p>
            </div>

            <div className="panel">
              <b>Field Information</b>
              <p>Field: {selectedRecord.field_name || "Not provided"}</p>
              <p>Crop: {selectedRecord.crop_type || "Not provided"}</p>
              <p>
                Area: {selectedRecord.field_area_acres ?? "Not provided"} acres
              </p>
            </div>

            {/* Agricultural Inspection Details */}
            <div className="panel">
              <b>Agricultural Inspection Details</b>
              <p>
                Sowing date: {formatSowingDate(selectedRecord.sowing_date)}
              </p>
              <p>
                Soil type: {selectedRecord.soil_type || "Not provided"}
              </p>
              <p>
                Irrigation method:{" "}
                {selectedRecord.irrigation_method || "Not provided"}
              </p>
            </div>

            {/* Visual Measurements */}
            <div className="panel">
              <b>Visual Measurements</b>
              <p>Brightness: {selectedRecord.brightness ?? "—"}</p>
              <p>
                Green coverage:{" "}
                {selectedRecord.green_coverage_percent ?? "—"}%
              </p>
              <p>Mean red: {selectedRecord.mean_red ?? "—"}</p>
              <p>Mean green: {selectedRecord.mean_green ?? "—"}</p>
              <p>Mean blue: {selectedRecord.mean_blue ?? "—"}</p>
            </div>

            {/* ML Results */}
            <div className="panel">
              <b>Machine Learning Results</b>
              <p>Model: {selectedRecord.ml_model || "Not available"}</p>
              <p>
                Visual pattern:{" "}
                {selectedRecord.anomaly_prediction || "Not available"}
              </p>
              <p>
                Prediction code: {selectedRecord.prediction_code ?? "—"}
              </p>
              <p>Anomaly score: {selectedRecord.anomaly_score ?? "—"}</p>
            </div>

            {/* Prediction Availability */}
            <div className="panel">
              <b>Prediction Availability</b>
              <p>Yield: {selectedRecord.yield_prediction_status || "Not available"}</p>
              <p>
                Disease detection:{" "}
                {selectedRecord.disease_detection_status || "Not available"}
              </p>
              <p>Created: {formatDate(selectedRecord.created_at)}</p>
            </div>
          </div>

          <div className="pipeline-note mt-4">
            <Info size={16} />
            <span>
              Anomaly detection identifies unusual visual patterns. It does
              not diagnose crop disease or predict crop yield.
            </span>
          </div>
        </section>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="panel">
              <p className="muted">Total Analyses</p>
              <h2>{total}</h2>
            </div>

            <div className="panel">
              <p className="muted">Records Loaded</p>
              <h2>{records.length}</h2>
            </div>

            <div className="panel">
              <p className="muted">Filtered Results</p>
              <h2>{filteredRecords.length}</h2>
            </div>
          </div>

          {/* History Table */}
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Previous Analyses</h3>
                <p>Search and review saved crop inspection records.</p>
              </div>
              <HistoryIcon size={22} />
            </div>

            <div className="form-field">
              <label>Search Records</label>
              <div className="input-icon-wrap">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search image, crop, farmer, field or location..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center">
                <LoaderCircle className="spin mx-auto" size={28} />
                <p>Loading analysis history...</p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="py-10 text-center">
                <HistoryIcon size={32} className="mx-auto" />
                <h3>No Analysis Records Found</h3>
                <p className="muted">
                  Analyse a wheat image to create your first record.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b">
                      <th className="p-3">ID</th>
                      <th className="p-3">Image</th>
                      <th className="p-3">Crop</th>
                      <th className="p-3">Farmer</th>
                      <th className="p-3">Field</th>
                      <th className="p-3">Visual Pattern</th>
                      <th className="p-3">Green Coverage</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr key={record.id} className="border-b">
                        <td className="p-3">#{record.id}</td>
                        <td className="p-3">{record.image_name}</td>
                        <td className="p-3">{record.crop_type}</td>
                        <td className="p-3">
                          {record.farmer_name || "—"}
                        </td>
                        <td className="p-3">
                          {record.field_name || "—"}
                        </td>
                        <td className="p-3">
                          {record.anomaly_prediction || "Unavailable"}
                        </td>
                        <td className="p-3">
                          {record.green_coverage_percent != null
                            ? `${record.green_coverage_percent}%`
                            : "—"}
                        </td>
                        <td className="p-3">
                          {formatDate(record.created_at)}
                        </td>
                        <td className="p-3">
                          <button
                            className="btn btn-primary"
                            type="button"
                            disabled={detailLoading}
                            onClick={() => viewDetails(record.id)}
                          >
                            {detailLoading ? (
                              <LoaderCircle className="spin" size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
