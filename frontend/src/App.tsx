
import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import Analysis from "./pages/Analysis";
import History from "./pages/History";
import Management from "./pages/Management";
import YieldPrediction from "./pages/YieldPrediction";
import Alerts from "./pages/Alerts";

import {
  Analytics,
  FieldMap,
  Reports,
  SettingsPage,
} from "./pages/Insights";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="analysis" element={<Analysis />} />
        <Route path="history" element={<History />} />

        <Route
          path="management"
          element={
            <Management
              kind={"farmers" as Parameters<typeof Management>[0]["kind"]}
            />
          }
        />

        <Route path="yield-prediction" element={<YieldPrediction />} />

        <Route path="analytics" element={<Analytics />} />
        <Route path="field-map" element={<FieldMap />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<SettingsPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
