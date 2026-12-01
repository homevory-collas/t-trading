import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAccount } from "../../hooks/useAccount.jsx";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { useState, useEffect } from "react";
import "../../styles/admin.css";

export default function AdminLayout() {
  const { user, logout } = useAccount();
  const { t, lang, setLang } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();

  const menuItems = [
    { path: "/admin", label: "overview", icon: "📊" },
    { path: "/admin/forex", label: "forex_fixed_time", icon: "💱" },
    { path: "/admin/mt5", label: "mt5_analytics", icon: "📈" },
    { path: "/admin/users", label: "user_management", icon: "👥" },
    { path: "/admin/traffic", label: "traffic_affiliate", icon: "🌐" },
    { path: "/admin/security", label: "security_logs", icon: "🛡️" },
    { path: "/admin/agents", label: "ai_agents", icon: "🤖" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
        <div className="sidebar-header">
          <h2>T-Trading Admin</h2>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? t("collapse_sidebar") : t("expand_sidebar")}
          >
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>
        <nav className="sidebar-nav">
          <ul>
            {menuItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{t(item.label)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-footer">
          <div className="admin-user">
            <span>{user?.email}</span>
            <span className="role-badge admin">ADMIN</span>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            🚪 {t("logout")}
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <h1>{t("admin_panel")}</h1>
          </div>
          <div className="topbar-right">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="lang-select"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="ja">日本語</option>
            </select>
            <span className="time-display">{new Date().toLocaleString()}</span>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}