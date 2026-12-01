import { useEffect, useState } from "react";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatCurrency, formatDate } from "../../utils/format.js";

export default function AdminUsers() {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers({ page, size: 20, search, country });
      setUsers(data);
      setTotalPages(Math.ceil((data.length || 100) / 20));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, [page, search, country]);

  const handleViewDetail = async (user) => {
    setDetailLoading(true);
    try {
      const detail = await adminApi.getUserDetail(user.id);
      setSelectedUser(detail);
    } catch (e) {
      console.error(e);
    }
    setDetailLoading(false);
  };

  const columns = [
    { key: "id", label: "id" },
    { key: "email", label: "email" },
    { key: "country", label: "country" },
    { key: "role", label: "role" },
    { key: "is_active", label: "status" },
    { key: "balance_demo", label: "demo_balance", format: formatCurrency },
    { key: "balance_real", label: "real_balance", format: formatCurrency },
    { key: "created_at", label: "created_at", format: formatDate },
    { key: "actions", label: "actions" },
  ];

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("user_management")}</h2>
        <div className="filters">
          <input
            type="text"
            placeholder={t("search_email")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
            className="filter-input"
          />
          <select
            value={country}
            onChange={(e) => { setCountry(e.target.value); setPage(1); }}
            className="filter-select"
          >
            <option value="">{t("all_countries")}</option>
            <option value="IN">India</option>
            <option value="ID">Indonesia</option>
            <option value="VN">Vietnam</option>
            <option value="TH">Thailand</option>
            <option value="PH">Philippines</option>
            <option value="SG">Singapore</option>
            <option value="JP">Japan</option>
            <option value="MY">Malaysia</option>
          </select>
        </div>
      </div>

      <div className="table-responsive">
        <table className="admin-table">
          <thead>
            <tr>
              {columns.map((col) => <th key={col.key}>{t(col.label)}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.map((user, i) => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.email}</td>
                <td>{user.country}</td>
                <td><span className={`role-badge ${user.role}`}>{user.role.toUpperCase()}</span></td>
                <td>
                  <span className={`status-badge ${user.is_active ? "active" : "inactive"}`}>
                    {user.is_active ? t("active") : t("inactive")}
                  </span>
                </td>
                <td>{formatCurrency(user.balance_demo)}</td>
                <td>{formatCurrency(user.balance_real)}</td>
                <td>{formatDate(user.created_at)}</td>
                <td>
                  <button className="btn-icon" onClick={() => handleViewDetail(user)}>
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

      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{t("user_detail")} - {selectedUser.email}</h3>
              <button onClick={() => setSelectedUser(null)}>✕</button>
            </div>
            <div className="modal-body">
              {detailLoading ? <div>{t("loading")}...</div> : (
                <div className="detail-grid">
                  <div><label>{t("id")}</label><span>{selectedUser.id}</span></div>
                  <div><label>{t("email")}</label><span>{selectedUser.email}</span></div>
                  <div><label>{t("phone")}</label><span>{selectedUser.phone || "-"}</span></div>
                  <div><label>{t("full_name")}</label><span>{selectedUser.full_name || "-"}</span></div>
                  <div><label>{t("country")}</label><span>{selectedUser.country}</span></div>
                  <div><label>{t("role")}</label><span><span className={`role-badge ${selectedUser.role}`}>{selectedUser.role.toUpperCase()}</span></span></div>
                  <div><label>{t("status")}</label><span>{selectedUser.is_active ? t("active") : t("inactive")}</span></div>
                  <div><label>{t("verified")}</label><span>{selectedUser.is_verified ? t("yes") : t("no")}</span></div>
                  <div><label>{t("demo_balance")}</label><span>{formatCurrency(selectedUser.balance_demo)}</span></div>
                  <div><label>{t("real_balance")}</label><span>{formatCurrency(selectedUser.balance_real)}</span></div>
                  <div><label>{t("created_at")}</label><span>{formatDate(selectedUser.created_at)}</span></div>
                  <div><label>{t("total_deposits")}</label><span>{formatCurrency(selectedUser.total_deposits)}</span></div>
                  <div><label>{t("total_withdrawals")}</label><span>{formatCurrency(selectedUser.total_withdrawals)}</span></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}