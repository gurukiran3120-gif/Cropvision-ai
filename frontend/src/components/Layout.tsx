
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Activity,
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  CloudSun,
  FileBarChart,
  FlaskConical,
  LayoutDashboard,
  Leaf,
  MapPinned,
  Menu,
  Settings,
  ShieldCheck,
  Sprout,
  Users,
  Wheat,
  History,
} from "lucide-react";

import { useState } from "react";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/analysis", label: "AI Crop Analysis", icon: FlaskConical },
  { to: "/yield-prediction", label: "Yield Prediction", icon: Wheat },
  { to: "/history", label: "Analysis History", icon: History },
  { to: "/farmers", label: "Farmers", icon: Users },
  { to: "/fields", label: "Fields", icon: Sprout },
  { to: "/map", label: "Field Map", icon: MapPinned },
  { to: "/inspections", label: "Inspections", icon: Activity },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/alerts", label: "Alerts & Risks", icon: Bell },
  { to: "/reports", label: "Reports", icon: FileBarChart },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    links.find((link) => link.to === location.pathname)?.label ||
    "Workspace";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Wheat size={23} />
          </div>
          <div>
            <strong>CropVision <span>AI</span></strong>
            <small>AGRICULTURE INTELLIGENCE</small>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-icon">
            <Leaf size={17} />
          </div>
          <div>
            <b>Field Operations</b>
            <small>Demo workspace</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <p className="nav-caption">WORKSPACE</p>

        <nav>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Alerts & Risks" && (
                <i className="nav-count">3</i>
              )}
            </NavLink>
          ))}
        </nav>

        <p className="nav-caption nav-bottom-label">PREFERENCES</p>

        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `nav-link ${isActive ? "active" : ""}`
          }
        >
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>

        <div className="sidebar-footer">
          <div className="avatar">AD</div>
          <div>
            <b>Admin User</b>
            <small>Administrator</small>
          </div>
          <ChevronDown size={15} />
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <b>{currentPage}</b>
          </div>

          <div className="top-actions">
            <div className="weather-chip">
              <CloudSun size={16} />
              27°C <span>Partly cloudy</span>
            </div>

            <button className="icon-button notification">
              <Bell size={18} />
              <i />
            </button>

            <div className="top-avatar">AD</div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>

        <footer className="footer">
          <span>© 2026 CropVision AI</span>
          <span>
            <ShieldCheck size={13} />
            AI-assisted agricultural insights · Demo workspace
          </span>
        </footer>
      </main>
    </div>
  );
}
