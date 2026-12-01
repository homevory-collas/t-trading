import { useEffect, useState } from "react";
import { useTabs } from "../../hooks/useTabs.jsx";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatCurrency, formatPercent } from "../../utils/format.js";

const TABS = [
  { key: "summary", label: "summary" },
  { key: "sources", label: "traffic_sources" },
  { key: "affiliates", label: "affiliate_performance" },
];

export default function AdminTraffic() {
  const { t } = useLanguage();
  const { activeTab, setActiveTab } = useTabs(TABS, "summary");
  const [summary, setSummary] = useState(null);
  const [sources, setSources] = useState([]);
  const [affiliates, setAffiliates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminApi.getTrafficSummary(),
      adminApi.getTrafficSources(),
      adminApi.getAffiliatePerformance(),
    ]).then(([s, src, aff]) => {
      if (mounted) {
        setSummary(s);
        setSources(src);
        setAffiliates(aff);
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="loading">{t("loading")}...</div>;

  const renderSummary = () => (
    <div className="stats-grid">
      {[
        { label: "pageviews", value: summary?.pageviews, format: formatNumber },
        { label: "new_registrations", value: summary?.new_registrations, format: formatNumber },
        { label: "depositing_users", value: summary?.depositing_users, format: formatNumber },
        { label: "conversion_rate", value: summary?.conversion_rate, format: (v) => formatPercent(v) },
        { label: "blocked_visits", value: summary?.blocked_visits, format: formatNumber },
      ].map((item, i) => (
        <div key={i} className="stat-card">
          <div className="stat-label">{t(item.label)}</div>
          <div className="stat-value">{item.format(item.value)}</div>
        </div>
      ))}
    </div>
  );

  const renderSources = () => (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("source")}</th>
            <th>{t("channel")}</th>
            <th>{t("pageviews")}</th>
            <th>{t("unique_ips")}</th>
            <th>{t("registrations")}</th>
            <th>{t("deposits")}</th>
            <th>{t("conversion")}</th>
            <th>{t("deposit_amount")}</th>
            <th>{t("blocked")}</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((s, i) => (
            <tr key={i}>
              <td>{s.source}</td>
              <td>{s.channel}</td>
              <td>{formatNumber(s.pageviews)}</td>
              <td>{formatNumber(s.unique_ips)}</td>
              <td>{formatNumber(s.registrations)}</td>
              <td>{formatNumber(s.deposits)}</td>
              <td>{formatPercent(s.conversion)}</td>
              <td>{formatCurrency(s.deposit_amount)}</td>
              <td>{formatNumber(s.blocked)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderAffiliates = () => (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("code")}</th>
            <th>{t("name")}</th>
            <th>{t("country")}</th>
            <th>{t("users")}</th>
            <th>{t("total_orders")}</th>
            <th>{t("wins")}</th>
            <th>{t("losses")}</th>
            <th>{t("platform_pnl")}</th>
            <th>{t("user_balances")}</th>
          </tr>
        </thead>
        <tbody>
          {affiliates.map((a, i) => (
            <tr key={i}>
              <td><strong>{a.code}</strong></td>
              <td>{a.name}</td>
              <td>{a.country}</td>
              <td>{formatNumber(a.users)}</td>
              <td>{formatNumber(a.total_orders)}</td>
              <td>{formatNumber(a.wins)}</td>
              <td>{formatNumber(a.losses)}</td>
              <td className={a.platform_pnl >= 0 ? "positive" : "negative"}>
                {formatCurrency(a.platform_pnl)}
              </td>
              <td>{formatCurrency(a.user_balances)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("traffic_affiliate")}</h2>
      </div>
      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>
      <div className="tab-content">
        {activeTab === "summary" && renderSummary()}
        {activeTab === "sources" && renderSources()}
        {activeTab === "affiliates" && renderAffiliates()}
      </div>
    </div>
  );
}