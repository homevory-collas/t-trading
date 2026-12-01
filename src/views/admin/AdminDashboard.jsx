import { useEffect, useState } from "react";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatCurrency } from "../../utils/format.js";
import { Link } from "react-router-dom";

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [agentsSummary, setAgentsSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminApi.getOverview(),
      adminApi.getAgentsSummary(),
    ]).then(([overview, agents]) => {
      if (mounted) {
        setData(overview);
        setAgentsSummary(agents);
        setLoading(false);
      }
    }).catch(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="loading">{t("loading")}...</div>;

  const cards = [
    { label: "total_users", value: data?.total_users || 0, format: formatNumber },
    { label: "active_users", value: data?.active_users || 0, format: formatNumber },
    { label: "total_deposits", value: data?.total_deposits || 0, format: formatCurrency },
    { label: "total_withdrawals", value: data?.total_withdrawals || 0, format: formatCurrency },
    { label: "net_deposits", value: data?.net_deposits || 0, format: formatCurrency },
    { label: "total_volume", value: data?.total_volume || 0, format: formatCurrency },
    { label: "pending_withdrawals", value: data?.pending_withdrawals || 0, format: formatNumber },
  ];

  const agentsCards = agentsSummary ? [
    { label: "total_agents", value: agentsSummary.total_agents, format: formatNumber },
    { label: "daily_tasks", value: agentsSummary.daily_tasks, format: formatNumber },
    { label: "daily_customers", value: agentsSummary.daily_customers, format: formatNumber },
    { label: "daily_chat_sessions", value: agentsSummary.daily_chat_sessions, format: formatNumber },
    { label: "daily_tokens", value: agentsSummary.daily_tokens, format: formatNumber },
    { label: "daily_tokens_cost_usd", value: agentsSummary.daily_tokens_cost_usd, format: formatCurrency },
    { label: "avg_trust_score", value: agentsSummary.avg_trust_score, format: (v) => v.toFixed(1) },
    { label: "avg_accuracy", value: agentsSummary.avg_accuracy, format: (v) => (v * 100).toFixed(1) + "%" },
    { label: "daily_attributed_volume", value: agentsSummary.daily_attributed_volume, format: formatCurrency },
    { label: "daily_attributed_profit", value: agentsSummary.daily_attributed_profit, format: formatCurrency },
    { label: "daily_commission", value: agentsSummary.daily_commission, format: formatCurrency },
  ] : [];

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("overview")}</h2>
      </div>

      <section className="dashboard-section">
        <div className="section-header">
          <h3>{t("summary")}</h3>
          <Link to="/admin/users" className="btn-link">{t("view_all")}</Link>
        </div>
        <div className="stats-grid">
          {cards.map((card, i) => (
            <div key={i} className="stat-card">
              <div className="stat-label">{t(card.label)}</div>
              <div className="stat-value">{card.format(card.value)}</div>
            </div>
          ))}
        </div>
      </section>

      {agentsSummary && (
        <section className="dashboard-section">
          <div className="section-header">
            <h3>{t("ai_agents")}</h3>
            <Link to="/admin/agents" className="btn-link">{t("view_all")}</Link>
          </div>
          <div className="stats-grid">
            {agentsCards.map((card, i) => (
              <div key={i} className="stat-card">
                <div className="stat-label">{t(card.label)}</div>
                <div className="stat-value">{card.format(card.value)}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}