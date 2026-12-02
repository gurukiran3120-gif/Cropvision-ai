
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Info,
  ShieldAlert,
  Filter,
  Leaf,
  Clock,
  RefreshCw,
  MapPin,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";

type AlertSeverity = "Medium" | "Low";
type AlertCategory = "Visual Anomaly" | "Inspection";

interface Inspection {
  id: number;
  image_name: string;
  crop_type: string | null;
  farmer_name: string | null;
  field_name: string | null;
  location: string | null;
  field_area_acres: number | null;
  ml_model: string | null;
  anomaly_prediction: string | null;
  prediction_code: number | null;
  anomaly_score: number | null;
  created_at: string | null;
}

interface HistoryResponse {
  status: string;
  total_records: number;
  returned_records: number;
  analyses: Inspection[];
}

interface AlertItem {
  id: number;
  title: string;
  description: string;
  severity: AlertSeverity;
  category: AlertCategory;
  createdAt: string | null;
  read: boolean;
}

function isUnusual(record: Inspection): boolean {
  const prediction = (record.anomaly_prediction || "").toLowerCase();

  return (
    record.prediction_code === -1 ||
    prediction.includes("unusual") ||
    prediction.includes("anomal") ||
    prediction.includes("outlier")
  );
}

function formatDate(value: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

function getLocation(record: Inspection): string {
  return [record.field_name, record.location]
    .filter(Boolean)
    .join(", ") || "Location unavailable";
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const loadAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<HistoryResponse>("/history/", {
        params: { skip: 0, limit: 100 },
      });

      const records = response.data.analyses || [];

      const generatedAlerts: AlertItem[] = records.map((record) => {
        const unusual = isUnusual(record);
        const crop = record.crop_type || "Crop";
        const location = getLocation(record);

        return {
          id: record.id,
          title: unusual
            ? "Unusual visual pattern detected"
            : "Crop inspection completed",
          description: unusual
            ? `Inspection #${record.id} for ${crop} at ${location} was flagged by the visual anomaly model. Review the image and inspection details.`
            : `Inspection #${record.id} for ${crop} at ${location} was saved successfully. The visual anomaly model did not flag an unusual pattern.`,
          severity: unusual ? "Medium" : "Low",
          category: unusual ? "Visual Anomaly" : "Inspection",
          createdAt: record.created_at,
          read: false,
        };
      });

      setAlerts((previous) =>
        generatedAlerts.map((newAlert) => {
          const existing = previous.find(
            (oldAlert) => oldAlert.id === newAlert.id
          );

          return existing
            ? { ...newAlert, read: existing.read }
            : newAlert;
        })
      );
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load inspection notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const totalInspections = alerts.length;

  const anomalyCount = alerts.filter(
    (alert) => alert.category === "Visual Anomaly"
  ).length;

  const normalCount = totalInspections - anomalyCount;

  const unreadCount = alerts.filter(
    (alert) => !alert.read
  ).length;

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      const matchesSeverity =
        severityFilter === "All" ||
        alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Unread" && !alert.read) ||
        (statusFilter === "Read" && alert.read);

      return matchesSeverity && matchesStatus;
    });
  }, [alerts, severityFilter, statusFilter]);

  function markAllAsRead() {
    setAlerts((previous) =>
      previous.map((alert) => ({
        ...alert,
        read: true,
      }))
    );
  }

  function markAsRead(id: number) {
    setAlerts((previous) =>
      previous.map((alert) =>
        alert.id === id
          ? { ...alert, read: true }
          : alert
      )
    );
  }

  function severityStyle(severity: AlertSeverity) {
    return severity === "Medium"
      ? "bg-amber-50 text-amber-700"
      : "bg-blue-50 text-blue-700";
  }

  return (
    <div className="page-stack space-y-6">
      <PageHeader
        eyebrow="MONITORING / NOTIFICATIONS"
        title="Alerts & Notifications"
        description="Monitor saved crop inspections and unusual visual patterns."
        action={
          <span className="demo-pill">
            <Bell size={14} className="mr-1 inline" />
            ALERT CENTRE
          </span>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Notifications are generated from actual saved inspection records.
        </p>

        <button
          onClick={() => void loadAlerts()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh alerts
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total inspections</p>
            <Bell className="text-gray-500" size={20} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {totalInspections}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Records returned by the history API
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Unread notifications</p>
            <Bell className="text-blue-600" size={20} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {unreadCount}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Awaiting review in this session
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Visual anomalies</p>
            <ShieldAlert className="text-amber-600" size={20} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {anomalyCount}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Flagged for image review
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Normal visual patterns</p>
            <Leaf className="text-green-700" size={20} />
          </div>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">
            {normalCount}
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            No unusual pattern flagged
          </p>
        </div>
      </div>

      {/* Notification list */}
      <section className="rounded-xl border bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b p-5 md:flex-row md:items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Notification centre
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Review inspection events and visual anomaly flags
            </p>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b bg-gray-50 p-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Filter size={16} />
            Filters
          </div>

          <select
            value={severityFilter}
            onChange={(event) => setSeverityFilter(event.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          >
            <option value="All">All severity levels</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          >
            <option value="All">All notifications</option>
            <option value="Unread">Unread</option>
            <option value="Read">Read</option>
          </select>
        </div>

        <div className="divide-y">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Loading inspection notifications...
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <Info
                className="mx-auto mb-3 text-red-500"
                size={28}
              />
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => void loadAlerts()}
                className="mt-4 text-sm font-medium text-blue-700 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                <Bell size={28} className="text-gray-400" />
              </div>

              <h3 className="text-lg font-semibold text-gray-800">
                No notifications available
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                No inspection records match the selected filters.
                Complete a crop image inspection to generate notifications.
              </p>

              <button
                onClick={() => {
                  setSeverityFilter("All");
                  setStatusFilter("All");
                }}
                className="mt-4 text-sm font-medium text-green-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex flex-col gap-4 p-5 transition hover:bg-gray-50 sm:flex-row sm:items-start ${
                  !alert.read ? "bg-blue-50/30" : ""
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${severityStyle(
                    alert.severity
                  )}`}
                >
                  {alert.category === "Visual Anomaly" ? (
                    <AlertTriangle size={19} />
                  ) : (
                    <Info size={19} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-gray-900">
                      {alert.title}
                    </h4>

                    {!alert.read && (
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                    )}
                  </div>

                  <p className="mt-1 text-sm text-gray-600">
                    {alert.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span
                      className={`rounded-full px-2.5 py-1 font-medium ${severityStyle(
                        alert.severity
                      )}`}
                    >
                      {alert.severity}
                    </span>

                    <span>{alert.category}</span>

                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} />
                      {formatDate(alert.createdAt)}
                    </span>
                  </div>
                </div>

                {!alert.read && (
                  <button
                    onClick={() => markAsRead(alert.id)}
                    className="shrink-0 text-sm font-medium text-blue-700 hover:underline"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Information note */}
      <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <MapPin
          className="mt-0.5 shrink-0 text-blue-700"
          size={19}
        />

        <div>
          <h4 className="text-sm font-semibold text-blue-900">
            About CropVision alerts
          </h4>

          <p className="mt-1 text-sm text-blue-800">
            Alerts are derived from saved inspection records.
            Unusual visual patterns are flagged for review and do not
            independently confirm crop disease, crop health or yield loss.
            Read status is maintained in the current page session and
            is not yet persisted in the database.
          </p>
        </div>
      </div>
    </div>
  );
}
