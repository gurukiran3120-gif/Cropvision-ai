
import axios from "axios";

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8001/api/v1",

  timeout: 60000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("cropvision_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export interface WheatAnalysisResult {
  status: string;
  message: string;
  image_name?: string;

  image_dimensions?: {
    width: number;
    height: number;
  };

  visual_features?: {
    brightness: number;
    green_coverage_percent: number;
    yellow_coverage_percent?: number;
    brown_coverage_percent?: number;
    mean_red: number;
    mean_green: number;
    mean_blue: number;
  };

  visual_analysis?: {
    green_coverage: number;
    yellow_coverage: number;
    brown_coverage: number;
  };

  ml_analysis?: {
    status: string;
    message: string;
    prediction_code: number | null;
    anomaly_score: number | null;
  };

  analysis_id?: number;
  database_status?: string;
}

export async function analyzeWheatImage(file: File) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await api.post<WheatAnalysisResult>(
    "/images/analyze",
    formData
  );

  return response.data;
}
