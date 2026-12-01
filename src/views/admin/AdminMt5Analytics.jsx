import { useEffect, useState } from "react";
import { useTabs } from "../../hooks/useTabs.jsx";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatCurrency, formatPercent } from "../../utils/format.js";

const TABS = [
  { key: "summary", label: "summary" },
  { key: "products", label: "products" },
  { key: "contracts", label: "contract_types" },
];

export default function AdminMt5Analytics() {
  const { t } = useLanguage();
  const { activeTab, setActiveTab } = useTabs(TABS, "summary");
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminApi.getMt5Summary(),
      adminApi.getMt5Products(),
      adminApi.getMt5ContractTypes(),
    ]).then(([s, p, c]) => {
      if (mounted) {
        setSummary(s);
        setProducts(p);
        setContracts(c);
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="loading">{t("loading")}...</div>;

  const renderSummary = () => (
    <div className="stats-grid">
      {[
        { label: "total_deposits", value: summary?.total_deposits },
        { label: "total_withdrawals", value: summary?.total_withdrawals },
        { label: "net_deposits", value: summary?.net_deposits },
        { label: "balance_pool", value: summary?.balance_pool },
        { label: "users_ai", value: summary?.users_ai, format: formatNumber },
        { label: "users_manual", value: summary?.users_manual, format: formatNumber },
        { label: "total_users", value: summary?.total_users, format: formatNumber },
        { label: "total_orders", value: summary?.total_orders, format: formatNumber },
        { label: "total_wins", value: summary?.total_wins, format: formatNumber },
        { label: "total_losses", value: summary?.total_losses, format: formatNumber },
        { label: "total_payout", value: summary?.total_payout },
        { label: "total_loss", value: summary?.total_loss },
        { label: "net_profit", value: summary?.net_profit },
      ].map((item, i) => (
        <div key={i} className="stat-card">
          <div className="stat-label">{t(item.label)}</div>
          <div className="stat-value">
            {(item.format || formatCurrency)(item.value)}
          </div>
        </div>
      ))}
    </div>
  );

  const renderProducts = () => (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("symbol")}</th>
            <th>{t("category")}</th>
            <th>{t("users")}</th>
            <th>{t("total_orders")}</th>
            <th>{t("ai_orders")}</th>
            <th>{t("ai_wins")}</th>
            <th>{t("ai_losses")}</th>
            <th>{t("client_profit")}</th>
            <th>{t("client_loss")}</th>
            <th>{t("platform_pnl")}</th>
            <th>{t("invested")}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => (
            <tr key={i}>
              <td><strong>{p.symbol}</strong></td>
              <td>{p.category}</td>
              <td>{formatNumber(p.users)}</td>
              <td>{formatNumber(p.total_orders)}</td>
              <td>{formatNumber(p.ai_orders)}</td>
              <td>{formatNumber(p.ai_wins)}</td>
              <td>{formatNumber(p.ai_losses)}</td>
              <td className="positive">{formatCurrency(p.client_profit)}</td>
              <td className="negative">{formatCurrency(p.client_loss)}</td>
              <td className={p.platform_pnl >= 0 ? "positive" : "negative"}>
                {formatCurrency(p.platform_pnl)}
              </td>
              <td>{formatCurrency(p.invested)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderContracts = () => (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("type")}</th>
            <th>{t("users")}</th>
            <th>{t("ai_orders")}</th>
            <th>{t("manual_orders")}</th>
            <th>{t("wins")}</th>
            <th>{t("losses")}</th>
            <th>{t("win_rate")}</th>
            <th>{t("client_profit")}</th>
            <th>{t("client_loss")}</th>
            <th>{t("platform_pnl")}</th>
          </tr>
        </thead>
        <tbody>
          {contracts.map((c, i) => (
            <tr key={i}>
              <td><strong>{c.type}</strong></td>
              <td>{formatNumber(c.users)}</td>
              <td>{formatNumber(c.ai_orders)}</td>
              <td>{formatNumber(c.manual_orders)}</td>
              <td>{formatNumber(c.wins)}</td>
              <td>{formatNumber(c.losses)}</td>
              <td>{formatPercent(c.win_rate)}</td>
              <td className="positive">{formatCurrency(c.client_profit)}</td>
              <td className="negative">{formatCurrency(c.client_loss)}</td>
              <td className={c.platform_pnl >= 0 ? "positive" : "negative"}>
                {formatCurrency(c.platform_pnl)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("mt5_analytics")}</h2>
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
        {activeTab === "products" && renderProducts()}
        {activeTab === "contracts" && renderContracts()}
      </div>
    </div>
  );
}