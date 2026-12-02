
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Leaf,
  RefreshCw,
  Users,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";

interface Inspection {
  id: number;
  crop_type?: string | null;
  farmer_name?: string | null;
  field_name?: string | null;
  location?: string | null;
  green_coverage_percent?: number | null;
  brightness?: number | null;
  prediction_code?: number | null;
  anomaly_prediction?: string | null;
  created_at?: string | null;
}

interface HistoryResponse {
  status: string;
  total_records: number;
  returned_records: number;
  analyses: Inspection[];
}

const COLORS = ["#16a34a", "#eab308", "#64748b", "#0ea5e9", "#a855f7"];

export default function Analytics() {
  const [records, setRecords] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAnalytics() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<HistoryResponse>("/history/", {
        params: { skip: 0, limit: 1000 },
      });

      setRecords(response.data.analyses || []);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to load analytics. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const summary = useMemo(() => {
    const total = records.length;

    const unusual = records.filter(
      (item) =>
        item.prediction_code === -1 ||
        /unusual|anomal|outlier/i.test(item.anomaly_prediction || "")
    ).length;

    const normal = total - unusual;

    const greenValues = records
      .map((item) => item.green_coverage_percent)
      .filter(
        (value): value is number =>
          typeof value === "number" && Number.isFinite(value)
      );

    const averageGreen = greenValues.length
      ? greenValues.reduce((sum, value) => sum + value, 0) /
        greenValues.length
      : null;

    return {
      total,
      unusual,
      normal,
      averageGreen,
      farmers: new Set(
        records.map((item) => item.farmer_name).filter(Boolean)
      ).size,
    };
  }, [records]);

  const cropData = useMemo(() => {
    const counts: Record<string, number> = {};

    records.forEach((item) => {
      const crop = item.crop_type || "Not specified";
      counts[crop] = (counts[crop] || 0) + 1;
    });

    return Object.entries(counts).map(([name, count]) => ({
      name,
      count,
    }));
  }, [records]);

  const patternData = [
    { name: "Normal visual patterns", value: summary.normal },
    { name: "Unusual visual patterns", value: summary.unusual },
  ];

  const trendData = useMemo(() => {
    const counts: Record<string, number> = {};

    records.forEach((item) => {
      if (!item.created_at) return;

      const date = new Date(item.created_at);
      if (Number.isNaN(date.getTime())) return;

      const key = date.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      });

      counts[key] = (counts[key] || 0) + 1;
    });

    return Object.entries(counts).map(([month, inspections]) => ({
      month,
      inspections,
    }));
  }, [records]);

  const farmerData = useMemo(() => {
    const counts: Record<string, number> = {};

    records.forEach((item) => {
      const farmer = item.farmer_name || "Not specified";
      counts[farmer] = (counts[farmer] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, inspections]) => ({ name, inspections }))
      .sort((a, b) => b.inspections - a.inspections)
      .slice(0, 8);
  }, [records]);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="INTELLIGENCE / DATA INSIGHTS"
        title="Analytics Dashboard"
        description="Explore crop inspections, visual patterns and farmer activity using saved inspection records."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={loadAnalytics}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="notice">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel p-8 text-center text-gray-500">
          Loading analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel">
              <Activity className="mb-3 text-blue-600" />
              <p className="text-sm text-gray-500">Total inspections</p>
              <h2 className="mt-1 text-3xl font-bold">{summary.total}</h2>
            </div>

            <div className="panel">
              <CheckCircle2 className="mb-3 text-green-600" />
              <p className="text-sm text-gray-500">Normal visual patterns</p>
              <h2 className="mt-1 text-3xl font-bold">{summary.normal}</h2>
            </div>

            <div className="panel">
              <AlertTriangle className="mb-3 text-amber-600" />
              <p className="text-sm text-gray-500">Unusual visual patterns</p>
              <h2 className="mt-1 text-3xl font-bold">{summary.unusual}</h2>
            </div>

            <div className="panel">
              <Users className="mb-3 text-purple-600" />
              <p className="text-sm text-gray-500">Farmers represented</p>
              <h2 className="mt-1 text-3xl font-bold">{summary.farmers}</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="panel">
              <div className="mb-5 flex items-center gap-2">
                <Leaf className="text-green-600" />
                <div>
                  <h3 className="font-semibold">Crop-wise inspections</h3>
                  <p className="text-xs text-gray-500">
                    Number of saved inspections for each crop
                  </p>
                </div>
              </div>

              {cropData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={cropData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#16a34a" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="py-16 text-center text-gray-500">
                  No crop inspection records available.
                </p>
              )}
            </section>

            <section className="panel">
              <div className="mb-5 flex items-center gap-2">
                <BarChart3 className="text-blue-600" />
                <div>
                  <h3 className="font-semibold">Visual pattern distribution</h3>
                  <p className="text-xs text-gray-500">
                    Normal versus unusual Isolation Forest results
                  </p>
                </div>
              </div>

              {summary.total ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={patternData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      <Cell fill="#16a34a" />
                      <Cell fill="#eab308" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="py-16 text-center text-gray-500">
                  No inspection records available.
                </p>
              )}
            </section>
          </div>

          <section className="panel">
            <h3 className="font-semibold">Inspection activity trend</h3>
            <p className="mb-5 text-xs text-gray-500">
              Monthly inspection records based on saved creation dates
            </p>

            {trendData.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="inspections"
                    name="Inspections"
                    stroke="#16a34a"
                    strokeWidth={3}
                    dot
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-gray-500">
                No dated inspection records available.
              </p>
            )}
          </section>

          <section className="panel">
            <h3 className="font-semibold">Farmer-wise inspection activity</h3>
            <p className="mb-5 text-xs text-gray-500">
              Top eight farmers by number of saved inspections
            </p>

            {farmerData.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={farmerData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="inspections"
                    name="Inspections"
                    fill="#0ea5e9"
                    radius={[0, 5, 5, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-gray-500">
                No farmer records available.
              </p>
            )}
          </section>

          <section className="panel">
            <h3 className="font-semibold">Visual measurement summary</h3>
            <p className="mb-4 text-xs text-gray-500">
              Average green-coloured pixel coverage across inspections
            </p>

            <p className="text-3xl font-bold text-green-700">
              {summary.averageGreen === null
                ? "N/A"
                : `${summary.averageGreen.toFixed(2)}%`}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              This is an image colour measurement, not a validated crop-health
              score or yield estimate.
            </p>
          </section>
        </>
      )}

      <p className="text-xs text-gray-500">
        Analytics are calculated from the latest 1,000 inspection records
        returned by the history API. These charts do not represent
        independently verified agricultural outcomes.
      </p>
    </div>
  );
}
