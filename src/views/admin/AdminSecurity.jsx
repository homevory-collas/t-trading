import { useEffect, useState } from "react";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatDate } from "../../utils/format.js";

export default function AdminSecurity() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [blockType, setBlockType] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getSecurityLogs({ page, size: 50, block_type: blockType });
      setLogs(data);
      setTotalPages(Math.ceil((data.length || 100) / 50));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const fetchPolicy = async () => {
    try {
      const data = await adminApi.getSecurityPolicy();
      setPolicy(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchPolicy();
  }, [page, blockType]);

  const blockTypes = [
    { value: "", label: "all_types" },
    { value: "VPN", label: "vpn" },
    { value: "PROXY", label: "proxy" },
    { value: "TOR", label: "tor" },
    { value: "COUNTRY_BLOCK", label: "country_block" },
    { value: "DATACENTER", label: "datacenter" },
  ];

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("security_logs")}</h2>
        <div className="filters">
          <select
            value={blockType}
            onChange={(e) => { setBlockType(e.target.value); setPage(1); }}
            className="filter-select"
          >
            {blockTypes.map((bt) => (
              <option key={bt.value} value={bt.value}>{t(bt.label)}</option>
            ))}
          </select>
        </div>
      </div>

      {policy && (
        <div className="policy-card">
          <h3>{t("security_policy")}</h3>
          <div className="policy-grid">
            <div className={`policy-item ${policy.block_vpn ? "enabled" : "disabled"}`}>
              <span className="policy-icon">{policy.block_vpn ? "✅" : "❌"}</span>
              <span>{t("block_vpn")}</span>
            </div>
            <div className={`policy-item ${policy.block_proxy ? "enabled" : "disabled"}`}>
              <span className="policy-icon">{policy.block_proxy ? "✅" : "❌"}</span>
              <span>{t("block_proxy")}</span>
            </div>
            <div className={`policy-item ${policy.block_tor ? "enabled" : "disabled"}`}>
              <span className="policy-icon">{policy.block_tor ? "✅" : "❌"}</span>
              <span>{t("block_tor")}</span>
            </div>
            <div className={`policy-item ${policy.block_datacenter ? "enabled" : "disabled"}`}>
              <span className="policy-icon">{policy.block_datacenter ? "✅" : "❌"}</span>
              <span>{t("block_datacenter")}</span>
            </div>
            <div className="policy-item">
              <span className="policy-icon">🌍</span>
              <span>{t("allowed_countries")}: {policy.allowed_countries?.join(", ")}</span>
            </div>
          </div>
        </div>
      )}

      <div className="table-responsive">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("ip")}</th>
              <th>{t("block_type")}</th>
              <th>{t("country")}</th>
              <th>{t("user_id")}</th>
              <th>{t("user_email")}</th>
              <th>{t("action")}</th>
              <th>{t("created_at")}</th>
              <th>{t("details")}</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, i) => (
              <tr key={log.id}>
                <td>{log.ip}</td>
                <td><span className={`block-type-badge ${log.block_type.toLowerCase()}`}>{log.block_type}</span></td>
                <td>{log.country || "-"}</td>
                <td>{log.user_id || "-"}</td>
                <td>{log.user_email || "-"}</td>
                <td><span className={`action-badge ${log.action}`}>{log.action}</span></td>
                <td>{formatDate(log.created_at)}</td>
                <td>
                  <button className="btn-icon" onClick={() => alert(JSON.stringify(log.details, null, 2))}>
                    👁️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
          {t("prev")}
        </button>
        <span>{t("page")} {page} / {totalPages}</span>
        <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>
          {t("next")}
        </button>
      </div>
    </div>
  );
}