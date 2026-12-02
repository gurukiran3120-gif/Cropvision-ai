
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  Download,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";

import PageHeader from "../components/PageHeader";

type Kind = "farmers" | "fields" | "inspections";

interface ManagementProps {
  kind: Kind;
}

interface Farmer {
  id: number;
  name: string;
  phone: string;
  district: string;
  status: string;
}

interface FieldRecord {
  id: number;
  farmer_id: number;
  name: string;
  crop_type: string;
  area_acres: number;
  location: string;
  soil_type?: string | null;
  irrigation_method?: string | null;
}

interface Inspection {
  id: number;
  image_name?: string;
  image_url?: string;
  image_path?: string;
  crop_type?: string;
  farmer_id?: number;
  field_id?: number;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_district?: string;
  field_name?: string;
  field_area_acres?: number;
  location?: string;
  soil_type?: string;
  irrigation_method?: string;
  sowing_date?: string;
  green_coverage_percent?: number;
  yellow_coverage_percent?: number;
  brown_coverage_percent?: number;
  brightness?: number;
  mean_red?: number;
  mean_green?: number;
  mean_blue?: number;
  prediction_code?: number;
  anomaly_prediction?: string;
  anomaly_score?: number;
  ml_model?: string;
  yield_prediction_status?: string;
  disease_detection_status?: string;
  created_at?: string;
}

interface HistoryResponse {
  analyses?: Inspection[];
  total_records?: number;
  items?: Inspection[];
}

interface FormState {
  name: string;
  phone: string;
  district: string;
  farmer_id: string;
  crop_type: string;
  area_acres: string;
  location: string;
  soil_type: string;
  irrigation_method: string;
}

const API_BASE = "http://127.0.0.1:8000/api/v1";
const PAGE_SIZE = 10;

const emptyForm: FormState = {
  name: "",
  phone: "",
  district: "",
  farmer_id: "",
  crop_type: "",
  area_acres: "",
  location: "",
  soil_type: "",
  irrigation_method: "",
};

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const errorData = await response.json();
      message = errorData.detail || errorData.message || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function downloadCSV<T extends object>(
  filename: string,
  rows: T[]
): void {
  if (!rows.length) {
    window.alert("No records available to export.");
    return;
  }

  const headers = Object.keys(rows[0]);

  const escapeCSV = (value: unknown) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => {
      const record = row as Record<string, unknown>;
      return headers.map((header) => escapeCSV(record[header])).join(",");
    }),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}

function formatDate(value?: string): string {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function isUnusual(inspection: Inspection): boolean {
  return (
    inspection.prediction_code === -1 ||
    /unusual|anomal|outlier/i.test(
      inspection.anomaly_prediction || ""
    )
  );
}

export default function Management({ kind }: ManagementProps) {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [fields, setFields] = useState<FieldRecord[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Inspection filters and pagination.
  const [selectedFarmer, setSelectedFarmer] = useState("");
  const [selectedField, setSelectedField] = useState("");
  const [selectedCrop, setSelectedCrop] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedInspection, setSelectedInspection] =
    useState<Inspection | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const isFarmers = kind === "farmers";
  const isFields = kind === "fields";
  const isInspections = kind === "inspections";

  const title = isFarmers
    ? "Farmer Management"
    : isFields
      ? "Field Management"
      : "Inspection Records";

  const description = isFarmers
    ? "Register and manage farmer information."
    : isFields
      ? "Manage agricultural fields and their details."
      : "Search, filter and review saved crop inspections.";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (isFarmers) {
        const data = await apiRequest<Farmer[]>("/farmers/");
        setFarmers(Array.isArray(data) ? data : []);
      }

      if (isFields) {
        const [fieldData, farmerData] = await Promise.all([
          apiRequest<FieldRecord[]>("/fields/"),
          apiRequest<Farmer[]>("/farmers/"),
        ]);

        setFields(Array.isArray(fieldData) ? fieldData : []);
        setFarmers(Array.isArray(farmerData) ? farmerData : []);
      }

      if (isInspections) {
        const [historyData, farmerData, fieldData] = await Promise.all([
          apiRequest<HistoryResponse | Inspection[]>(
            "/history/?skip=0&limit=1000"
          ),
          apiRequest<Farmer[]>("/farmers/"),
          apiRequest<FieldRecord[]>("/fields/"),
        ]);

        const records = Array.isArray(historyData)
          ? historyData
          : historyData.analyses || historyData.items || [];

        setInspections(records);
        setFarmers(Array.isArray(farmerData) ? farmerData : []);
        setFields(Array.isArray(fieldData) ? fieldData : []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load records."
      );
    } finally {
      setLoading(false);
    }
  }, [isFarmers, isFields, isInspections]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredFarmers = useMemo(() => {
    const search = query.toLowerCase();

    return farmers.filter((farmer) =>
      [
        farmer.name,
        farmer.phone,
        farmer.district,
        farmer.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search)
    );
  }, [farmers, query]);

  const filteredFields = useMemo(() => {
    const search = query.toLowerCase();

    return fields.filter((field) => {
      const farmer = farmers.find(
        (item) => item.id === field.farmer_id
      );

      return [
        field.name,
        field.crop_type,
        field.location,
        field.soil_type,
        farmer?.name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);
    });
  }, [fields, farmers, query]);

  const filteredInspections = useMemo(() => {
    const search = query.toLowerCase();

    return inspections.filter((inspection) => {
      const farmer = farmers.find(
        (item) => item.id === inspection.farmer_id
      );

      const field = fields.find(
        (item) => item.id === inspection.field_id
      );

      const farmerName = inspection.farmer_name || farmer?.name || "";
      const fieldName = inspection.field_name || field?.name || "";

      const matchesSearch = [
        inspection.image_name,
        inspection.crop_type,
        farmerName,
        fieldName,
        inspection.location,
        inspection.farmer_id,
        inspection.field_id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);

      const matchesFarmer =
        !selectedFarmer ||
        String(inspection.farmer_id ?? "") === selectedFarmer;

      const matchesField =
        !selectedField ||
        String(inspection.field_id ?? "") === selectedField;

      const matchesCrop =
        !selectedCrop ||
        inspection.crop_type === selectedCrop;

      const matchesStatus =
        selectedStatus === "all" ||
        (selectedStatus === "unusual" && isUnusual(inspection)) ||
        (selectedStatus === "normal" && !isUnusual(inspection));

      return (
        matchesSearch &&
        matchesFarmer &&
        matchesField &&
        matchesCrop &&
        matchesStatus
      );
    });
  }, [
    inspections,
    farmers,
    fields,
    query,
    selectedFarmer,
    selectedField,
    selectedCrop,
    selectedStatus,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredInspections.length / PAGE_SIZE)
  );

  const paginatedInspections = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredInspections.slice(start, start + PAGE_SIZE);
  }, [filteredInspections, currentPage]);

  const availableFilterFields = selectedFarmer
    ? fields.filter(
        (field) => String(field.farmer_id) === selectedFarmer
      )
    : fields;

  const cropOptions = Array.from(
    new Set(
      inspections
        .map((item) => item.crop_type)
        .filter((crop): crop is string => Boolean(crop))
    )
  ).sort();

  function updateForm(key: keyof FormState, value: string) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetInspectionFilters() {
    setQuery("");
    setSelectedFarmer("");
    setSelectedField("");
    setSelectedCrop("");
    setSelectedStatus("all");
    setCurrentPage(1);
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function startEdit(record: Farmer | FieldRecord) {
    setEditingId(record.id);
    setError("");
    setSuccess("");

    if (isFarmers) {
      const farmer = record as Farmer;

      setForm({
        ...emptyForm,
        name: farmer.name,
        phone: farmer.phone,
        district: farmer.district,
      });
    } else if (isFields) {
      const field = record as FieldRecord;

      setForm({
        ...emptyForm,
        farmer_id: String(field.farmer_id),
        name: field.name,
        crop_type: field.crop_type,
        area_acres: String(field.area_acres),
        location: field.location,
        soil_type: field.soil_type || "",
        irrigation_method: field.irrigation_method || "",
      });
    }

    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (isFarmers) {
        const payload = {
          name: form.name.trim(),
          phone: form.phone.trim(),
          district: form.district.trim(),
        };

        if (editingId !== null) {
          await apiRequest(`/farmers/${editingId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          setSuccess("Farmer updated successfully.");
        } else {
          await apiRequest("/farmers/", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          setSuccess("Farmer registered successfully.");
        }
      }

      if (isFields) {
        const payload = {
          farmer_id: Number(form.farmer_id),
          name: form.name.trim(),
          crop_type: form.crop_type,
          area_acres: Number(form.area_acres),
          location: form.location.trim(),
          soil_type: form.soil_type.trim() || null,
          irrigation_method: form.irrigation_method.trim() || null,
        };

        if (editingId !== null) {
          await apiRequest(`/fields/${editingId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          setSuccess("Field updated successfully.");
        } else {
          await apiRequest("/fields/", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          setSuccess("Field registered successfully.");
        }
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save record."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number, recordName: string) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${recordName}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      if (isFarmers) {
        await apiRequest(`/farmers/${id}`, { method: "DELETE" });
      } else if (isFields) {
        await apiRequest(`/fields/${id}`, { method: "DELETE" });
      }

      setSuccess("Record deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete record."
      );
    }
  }

  function handleExport() {
    if (isFarmers) {
      downloadCSV("farmers.csv", filteredFarmers);
      return;
    }

    if (isFields) {
      downloadCSV("fields.csv", filteredFields);
      return;
    }

    downloadCSV("inspections.csv", filteredInspections);
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100";

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Search and actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={`Search ${kind}...`}
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={16} />
            Export CSV
          </button>

          {!isInspections && (
            <button
              type="button"
              onClick={openAddForm}
              className={buttonClass}
            >
              <Plus size={17} />
              Add {isFarmers ? "Farmer" : "Field"}
            </button>
          )}
        </div>
      </div>

      {/* Inspection filters */}
      {isInspections && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
            <Filter size={17} />
            Filter inspection records
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={selectedFarmer}
              onChange={(event) => {
                setSelectedFarmer(event.target.value);
                setSelectedField("");
                setCurrentPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Farmers</option>
              {farmers.map((farmer) => (
                <option key={farmer.id} value={farmer.id}>
                  {farmer.name}
                </option>
              ))}
            </select>

            <select
              value={selectedField}
              onChange={(event) => {
                setSelectedField(event.target.value);
                setCurrentPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Fields</option>
              {availableFilterFields.map((field) => (
                <option key={field.id} value={field.id}>
                  {field.name}
                </option>
              ))}
            </select>

            <select
              value={selectedCrop}
              onChange={(event) => {
                setSelectedCrop(event.target.value);
                setCurrentPage(1);
              }}
              className={inputClass}
            >
              <option value="">All Crops</option>
              {cropOptions.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(event) => {
                setSelectedStatus(event.target.value);
                setCurrentPage(1);
              }}
              className={inputClass}
            >
              <option value="all">All Results</option>
              <option value="normal">Normal visual pattern</option>
              <option value="unusual">Unusual visual pattern</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-gray-500">
              Showing {filteredInspections.length} matching records
            </p>
            <button
              type="button"
              onClick={resetInspectionFilters}
              className="text-sm font-medium text-green-700 hover:underline"
            >
              Clear all filters
            </button>
          </div>
        </div>
      )}

      {/* Farmer and Field form */}
      {showForm && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId !== null
                ? `Edit ${isFarmers ? "Farmer" : "Field"}`
                : `Register New ${isFarmers ? "Farmer" : "Field"}`}
            </h2>

            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {isFarmers && (
              <>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Farmer Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.name}
                    onChange={(event) =>
                      updateForm("name", event.target.value)
                    }
                    placeholder="Enter farmer name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Phone Number *
                  </label>
                  <input
                    required
                    minLength={10}
                    maxLength={20}
                    value={form.phone}
                    onChange={(event) =>
                      updateForm("phone", event.target.value)
                    }
                    placeholder="Enter phone number"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    District *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.district}
                    onChange={(event) =>
                      updateForm("district", event.target.value)
                    }
                    placeholder="Enter district"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {isFields && (
              <>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Farmer *
                  </label>
                  <select
                    required
                    value={form.farmer_id}
                    onChange={(event) =>
                      updateForm("farmer_id", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select farmer</option>
                    {farmers
                      .filter(
                        (farmer) =>
                          farmer.status === "Active" ||
                          farmer.id === Number(form.farmer_id)
                      )
                      .map((farmer) => (
                        <option key={farmer.id} value={farmer.id}>
                          {farmer.name} — {farmer.district}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Field Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.name}
                    onChange={(event) =>
                      updateForm("name", event.target.value)
                    }
                    placeholder="Enter field name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Crop Type *
                  </label>
                  <select
                    required
                    value={form.crop_type}
                    onChange={(event) =>
                      updateForm("crop_type", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select crop</option>
                    {[
                      "Wheat",
                      "Rice",
                      "Maize",
                      "Cotton",
                      "Sugarcane",
                      "Ragi",
                      "Other",
                    ].map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Area (Acres) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.area_acres}
                    onChange={(event) =>
                      updateForm("area_acres", event.target.value)
                    }
                    placeholder="Enter field area"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Location *
                  </label>
                  <input
                    required
                    maxLength={200}
                    value={form.location}
                    onChange={(event) =>
                      updateForm("location", event.target.value)
                    }
                    placeholder="Village, district, state"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Soil Type
                  </label>
                  <select
                    value={form.soil_type}
                    onChange={(event) =>
                      updateForm("soil_type", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select soil type</option>
                    {[
                      "Red soil",
                      "Black soil",
                      "Alluvial soil",
                      "Laterite soil",
                      "Sandy soil",
                      "Clay soil",
                      "Other",
                    ].map((soil) => (
                      <option key={soil} value={soil}>
                        {soil}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Irrigation Method
                  </label>
                  <select
                    value={form.irrigation_method}
                    onChange={(event) =>
                      updateForm("irrigation_method", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select irrigation</option>
                    {[
                      "Drip",
                      "Sprinkler",
                      "Flood",
                      "Rainfed",
                      "Canal",
                      "Other",
                    ].map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center gap-2 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className={buttonClass}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Record"
                    : "Save Record"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Data tables */}
      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Loading records...
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {isFarmers && (
            <>
              <div className="border-b border-gray-200 px-5 py-4">
                <h2 className="font-semibold text-gray-900">
                  Farmers ({filteredFarmers.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-5 py-3 font-medium">ID</th>
                      <th className="px-5 py-3 font-medium">Name</th>
                      <th className="px-5 py-3 font-medium">Phone</th>
                      <th className="px-5 py-3 font-medium">District</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredFarmers.map((farmer) => (
                      <tr key={farmer.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3">{farmer.id}</td>
                        <td className="px-5 py-3 font-medium text-gray-900">
                          {farmer.name}
                        </td>
                        <td className="px-5 py-3">{farmer.phone}</td>
                        <td className="px-5 py-3">{farmer.district}</td>
                        <td className="px-5 py-3">
                          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                            {farmer.status}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(farmer)}
                              className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                              title="Edit farmer"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete(farmer.id, farmer.name)
                              }
                              className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50"
                              title="Delete farmer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredFarmers.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-10 text-center text-gray-500"
                        >
                          No farmers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {isFields && (
            <>
              <div className="border-b border-gray-200 px-5 py-4">
                <h2 className="font-semibold text-gray-900">
                  Fields ({filteredFields.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-5 py-3 font-medium">ID</th>
                      <th className="px-5 py-3 font-medium">Field</th>
                      <th className="px-5 py-3 font-medium">Farmer</th>
                      <th className="px-5 py-3 font-medium">Crop</th>
                      <th className="px-5 py-3 font-medium">Area</th>
                      <th className="px-5 py-3 font-medium">Location</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredFields.map((field) => {
                      const farmer = farmers.find(
                        (item) => item.id === field.farmer_id
                      );

                      return (
                        <tr key={field.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3">{field.id}</td>
                          <td className="px-5 py-3 font-medium text-gray-900">
                            {field.name}
                          </td>
                          <td className="px-5 py-3">
                            {farmer?.name || `Farmer #${field.farmer_id}`}
                          </td>
                          <td className="px-5 py-3">{field.crop_type}</td>
                          <td className="px-5 py-3">
                            {field.area_acres} acres
                          </td>
                          <td className="px-5 py-3">{field.location}</td>
                          <td className="px-5 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(field)}
                                className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                                title="Edit field"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleDelete(field.id, field.name)
                                }
                                className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50"
                                title="Delete field"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredFields.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-5 py-10 text-center text-gray-500"
                        >
                          No fields found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {isInspections && (
            <>
              <div className="border-b border-gray-200 px-5 py-4">
                <h2 className="font-semibold text-gray-900">
                  Inspection History ({filteredInspections.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-5 py-3 font-medium">ID</th>
                      <th className="px-5 py-3 font-medium">Image</th>
                      <th className="px-5 py-3 font-medium">Farmer</th>
                      <th className="px-5 py-3 font-medium">Field</th>
                      <th className="px-5 py-3 font-medium">Crop</th>
                      <th className="px-5 py-3 font-medium">
                        Green Coverage
                      </th>
                      <th className="px-5 py-3 font-medium">Visual Result</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-5 py-3 font-medium">Details</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedInspections.map((inspection) => {
                      const farmer = farmers.find(
                        (item) => item.id === inspection.farmer_id
                      );

                      const field = fields.find(
                        (item) => item.id === inspection.field_id
                      );

                      const unusual = isUnusual(inspection);

                      return (
                        <tr key={inspection.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3">{inspection.id}</td>
                          <td className="max-w-[180px] truncate px-5 py-3">
                            {inspection.image_name || "—"}
                          </td>
                          <td className="px-5 py-3">
                            {inspection.farmer_name ||
                              farmer?.name ||
                              (inspection.farmer_id
                                ? `Farmer #${inspection.farmer_id}`
                                : "—")}
                          </td>
                          <td className="px-5 py-3">
                            {inspection.field_name ||
                              field?.name ||
                              (inspection.field_id
                                ? `Field #${inspection.field_id}`
                                : "—")}
                          </td>
                          <td className="px-5 py-3">
                            {inspection.crop_type || "—"}
                          </td>
                          <td className="px-5 py-3">
                            {typeof inspection.green_coverage_percent === "number"
                              ? `${inspection.green_coverage_percent.toFixed(2)}%`
                              : "—"}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                unusual
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-green-50 text-green-700"
                              }`}
                            >
                              {unusual
                                ? "Unusual pattern"
                                : "Normal pattern"}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            {formatDate(inspection.created_at)}
                          </td>
                          <td className="px-5 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedInspection(inspection)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50"
                            >
                              <Eye size={14} />
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredInspections.length === 0 && (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-5 py-10 text-center text-gray-500"
                        >
                          No inspection records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {filteredInspections.length > 0 && (
                <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-gray-500">
                    Page {currentPage} of {totalPages}
                    {" · "}
                    {filteredInspections.length} records
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={16} />
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.min(totalPages, page + 1)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Inspection detail modal */}
      {selectedInspection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedInspection(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Inspection #{selectedInspection.id}
                </h2>
                <p className="text-xs text-gray-500">
                  {formatDate(selectedInspection.created_at)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInspection(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {selectedInspection.image_url && (
                <img
                  src={
                    selectedInspection.image_url.startsWith("http")
                      ? selectedInspection.image_url
                      : `http://127.0.0.1:8000${selectedInspection.image_url}`
                  }
                  alt={selectedInspection.image_name || "Crop inspection"}
                  className="max-h-72 w-full rounded-lg bg-gray-50 object-contain"
                />
              )}

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Farmer and Field Information
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Detail label="Farmer" value={selectedInspection.farmer_name || farmers.find((f) => f.id === selectedInspection.farmer_id)?.name} />
                  <Detail label="Farmer ID" value={selectedInspection.farmer_id} />
                  <Detail label="Phone" value={selectedInspection.farmer_phone} />
                  <Detail label="District" value={selectedInspection.farmer_district} />
                  <Detail label="Field" value={selectedInspection.field_name || fields.find((f) => f.id === selectedInspection.field_id)?.name} />
                  <Detail label="Field ID" value={selectedInspection.field_id} />
                  <Detail label="Crop" value={selectedInspection.crop_type} />
                  <Detail label="Area" value={selectedInspection.field_area_acres != null ? `${selectedInspection.field_area_acres} acres` : undefined} />
                  <Detail label="Location" value={selectedInspection.location} />
                  <Detail label="Sowing Date" value={selectedInspection.sowing_date} />
                  <Detail label="Soil Type" value={selectedInspection.soil_type} />
                  <Detail label="Irrigation" value={selectedInspection.irrigation_method} />
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Image Analysis Features
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Detail
                    label="Green Coverage"
                    value={
                      selectedInspection.green_coverage_percent != null
                        ? `${selectedInspection.green_coverage_percent.toFixed(2)}%`
                        : undefined
                    }
                  />
                  <Detail
                    label="Brightness"
                    value={selectedInspection.brightness}
                  />
                  <Detail label="Mean Red" value={selectedInspection.mean_red} />
                  <Detail label="Mean Green" value={selectedInspection.mean_green} />
                  <Detail label="Mean Blue" value={selectedInspection.mean_blue} />
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Model Output
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Detail
                    label="Visual Pattern"
                    value={
                      isUnusual(selectedInspection)
                        ? "Unusual visual pattern"
                        : "Normal visual pattern"
                    }
                  />
                  <Detail
                    label="Prediction Code"
                    value={selectedInspection.prediction_code}
                  />
                  <Detail
                    label="Anomaly Score"
                    value={selectedInspection.anomaly_score}
                  />
                  <Detail
                    label="Model"
                    value={selectedInspection.ml_model}
                  />
                  <Detail
                    label="Yield Prediction"
                    value={
                      selectedInspection.yield_prediction_status ||
                      "Not available"
                    }
                  />
                  <Detail
                    label="Disease Detection"
                    value={
                      selectedInspection.disease_detection_status ||
                      "Not available"
                    }
                  />
                </div>

                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  The visual pattern result is based on the currently
                  configured image-feature outlier model. It is not a
                  confirmed crop disease diagnosis or a field-level yield
                  prediction.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-900">
        {value === undefined || value === null || value === ""
          ? "—"
          : value}
      </p>
    </div>
  );
}
