// Wallet page: Deposit, Withdraw, Transaction History
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "../hooks/useAccount.jsx";
import { useLanguage } from "../hooks/useLanguage.jsx";
import Icon from "../components/Icon.jsx";
import "./Wallet.css";

const METHOD_ICONS = {
  tron: "🔷",
  ethereum: "◇",
  bitcoin: "₿",
  card: "💳",
  bank: "🏦",
};

function Wallet() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const {
    user,
    mode,
    account,
    walletLoading,
    refreshRealBalance,
    deposit,
    simulateDeposit,
    withdraw,
    getTransactionHistory,
    getWithdrawalHistory,
    getDepositMethods,
    getWithdrawalMethods,
  } = useAccount();

  if (!user) {
    navigate("/login");
    return null;
  }

  const [activeTab, setActiveTab] = useState("overview");
  const [depositMethods, setDepositMethods] = useState([]);
  const [withdrawalMethods, setWithdrawalMethods] = useState([]);
  const [selectedDepositMethod, setSelectedDepositMethod] = useState(null);
  const [selectedWithdrawalMethod, setSelectedWithdrawalMethod] = useState(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawDestination, setWithdrawDestination] = useState("");
  const [withdraw2FA, setWithdraw2FA] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [depositResult, setDepositResult] = useState(null);
  const [withdrawResult, setWithdrawResult] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    getDepositMethods().then((res) => setDepositMethods(res.methods || []));
    getWithdrawalMethods().then((res) => setWithdrawalMethods(res.methods || []));
  }, [getDepositMethods, getWithdrawalMethods]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    const [txs, wds] = await Promise.all([
      getTransactionHistory({ limit: 50 }),
      getWithdrawalHistory({ limit: 50 }),
    ]);
    setTransactions(txs || []);
    setWithdrawals(wds || []);
    setHistoryLoading(false);
  }, [getTransactionHistory, getWithdrawalHistory]);

  useEffect(() => {
    if (activeTab === "history" || activeTab === "withdrawals") loadHistory();
  }, [activeTab, loadHistory]);

  useEffect(() => {
    if (activeTab === "overview") refreshRealBalance();
  }, [activeTab, refreshRealBalance]);

  const handleDeposit = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      setErrors({ amount: t("wallet.errAmount") });
      return;
    }
    if (!selectedDepositMethod) {
      setErrors({ method: t("wallet.errMethod") });
      return;
    }
    const method = depositMethods.find((m) => m.id === selectedDepositMethod);
    if (method && (parseFloat(depositAmount) < method.min_amount || parseFloat(depositAmount) > method.max_amount)) {
      setErrors({ amount: t("wallet.errAmountRange", { min: method.min_amount, max: method.max_amount, currency: method.currency }) });
      return;
    }

    const result = await deposit({
      amount: parseFloat(depositAmount),
      currency: method?.currency || "USD",
      method: selectedDepositMethod,
    });
    if (result.ok) {
      setDepositResult(result.data);
      setDepositAmount("");
    } else {
      setErrors({ form: result.error });
    }
  };

  const handleSimulateDeposit = async () => {
    if (!depositResult?.payment_id) return;
    const result = await simulateDeposit(depositResult.payment_id);
    if (result.ok) {
      setDepositResult({ ...depositResult, status: "completed", tx_hash: result.data.tx_hash });
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      setErrors({ amount: t("wallet.errAmount") });
      return;
    }
    if (!selectedWithdrawalMethod) {
      setErrors({ method: t("wallet.errMethod") });
      return;
    }
    if (!withdrawDestination.trim()) {
      setErrors({ destination: t("wallet.errDestination") });
      return;
    }
    const method = withdrawalMethods.find((m) => m.id === selectedWithdrawalMethod);
    if (method && (parseFloat(withdrawAmount) < method.min_amount || parseFloat(withdrawAmount) > method.max_amount)) {
      setErrors({ amount: t("wallet.errAmountRange", { min: method.min_amount, max: method.max_amount, currency: method.currency }) });
      return;
    }
    const available = account.balance;
    if (parseFloat(withdrawAmount) > available) {
      setErrors({ amount: t("wallet.errInsufficient", { available }) });
      return;
    }

    const result = await withdraw({
      amount: parseFloat(withdrawAmount),
      currency: method?.currency || "USDT",
      method: selectedWithdrawalMethod,
      destination: withdrawDestination.trim(),
      two_fa_code: withdraw2FA || undefined,
    });
    if (result.ok) {
      setWithdrawResult(result.data);
      setWithdrawAmount("");
      setWithdrawDestination("");
      setWithdraw2FA("");
    } else {
      setErrors({ form: result.error });
    }
  };

  const formatDate = (iso) => {
    if (!iso) return "-";
    return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: "badge--amber",
      completed: "badge--green",
      failed: "badge--red",
      cancelled: "badge--gray",
      rejected: "badge--red",
      processing: "badge--blue",
    };
    return <span className={`badge ${styles[status] || "badge--gray"}`}>{t(`wallet.status.${status}`) || status}</span>;
  };

  const getTypeLabel = (type) => t(`wallet.type.${type}`) || type;

  const renderOverview = () => (
    <div className="wallet-overview">
      <div className="wallet-cards">
        <div className="wallet-card wallet-card--demo">
          <div className="wallet-card__label">{t("wallet.demoBalance")}</div>
          <div className="wallet-card__amount">{account.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="wallet-card__currency">USD (Demo)</div>
          <button className="btn btn--outline btn--sm" onClick={() => setMode("demo")}>
            {t("wallet.switchToDemo")}
          </button>
        </div>
        <div className="wallet-card wallet-card--real">
          <div className="wallet-card__label">{t("wallet.realBalance")}</div>
          <div className="wallet-card__amount">{account.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="wallet-card__currency">USD (Real)</div>
          {walletLoading && <span className="loading-dot" />}
          <div className="wallet-card__actions">
            <button className="btn btn--primary btn--sm" onClick={() => setActiveTab("deposit")}>
              <Icon name="plus" size={16} /> {t("wallet.deposit")}
            </button>
            <button className="btn btn--outline btn--sm" onClick={() => setActiveTab("withdraw")} disabled={account.balance <= 0}>
              <Icon name="minus" size={16} /> {t("wallet.withdraw")}
            </button>
          </div>
        </div>
      </div>

      <div className="wallet-quick-actions">
        <button className="quick-action" onClick={() => setActiveTab("deposit")}>
          <Icon name="plus-circle" size={28} />
          <span>{t("wallet.deposit")}</span>
        </button>
        <button className="quick-action" onClick={() => setActiveTab("withdraw")} disabled={account.balance <= 0}>
          <Icon name="minus-circle" size={28} />
          <span>{t("wallet.withdraw")}</span>
        </button>
        <button className="quick-action" onClick={() => setActiveTab("history")}>
          <Icon name="history" size={28} />
          <span>{t("wallet.history")}</span>
        </button>
      </div>
    </div>
  );

  const renderDeposit = () => (
    <div className="wallet-deposit">
      <h2>{t("wallet.deposit")}</h2>
      <p className="wallet-subtitle">{t("wallet.depositSubtitle")}</p>

      <form onSubmit={handleDeposit} className="wallet-form">
        <div className="method-selector">
          <label>{t("wallet.selectMethod")}</label>
          <div className="method-grid">
            {depositMethods.map((method) => (
              <button
                key={method.id}
                type="button"
                className={"method-card " + (selectedDepositMethod === method.id ? "is-selected" : "")}
                onClick={() => {
                  setSelectedDepositMethod(method.id);
                  setErrors((prev) => ({ ...prev, method: null }));
                }}
              >
                <span className="method-icon">{METHOD_ICONS[method.icon] || "💰"}</span>
                <span className="method-name">{method.name}</span>
                <span className="method-details">
                  {method.currency} · {method.network}
                  <br />
                  <small>Fee: {method.fee} {method.currency} · {method.processing_time}</small>
                </span>
              </button>
            ))}
          </div>
          {errors.method && <span className="field__error">{errors.method}</span>}
        </div>

        <div className="field">
          <label className="field__label">{t("wallet.amount")} ({selectedDepositMethod ? depositMethods.find(m => m.id === selectedDepositMethod)?.currency || "USD" : "USD"})</label>
          <input
            className={"field__input " + (errors.amount ? "field__input--error" : "")}
            type="number"
            step="0.01"
            min="1"
            value={depositAmount}
            onChange={(e) => {
              setDepositAmount(e.target.value);
              setErrors((prev) => ({ ...prev, amount: null }));
            }}
            placeholder={t("wallet.amountPh")}
          />
          {errors.amount && <span className="field__error">{errors.amount}</span>}
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={walletLoading}>
          {walletLoading ? t("wallet.processing") : t("wallet.createDeposit")}
        </button>
      </form>

      {depositResult && (
        <div className="deposit-result">
          <h3>{t("wallet.depositCreated")}</h3>
          {depositResult.address && (
            <div className="deposit-details">
              <p>{t("wallet.sendTo")}</p>
              <div className="address-box">
                <code>{depositResult.address}</code>
                <button className="btn btn--ghost btn--sm" onClick={() => navigator.clipboard.writeText(depositResult.address)}>
                  <Icon name="copy" size={16} /> {t("wallet.copy")}
                </button>
              </div>
              {depositResult.qr_code && (
                <img src={depositResult.qr_code} alt="QR Code" className="qr-code" />
              )}
              <p className="caption">{t("wallet.networkNotice", { network: depositMethods.find(m => m.id === selectedDepositMethod)?.network })}</p>
              <button className="btn btn--outline" onClick={handleSimulateDeposit}>
                {t("wallet.simulateDeposit")}
              </button>
            </div>
          )}
          {depositResult.payment_url && (
            <a href={depositResult.payment_url} target="_blank" rel="noopener" className="btn btn--primary btn--lg btn--block">
              {t("wallet.payWithCard")}
            </a>
          )}
          {depositResult.metadata && (
            <div className="deposit-details">
              <pre>{JSON.stringify(JSON.parse(depositResult.metadata), null, 2)}</pre>
            </div>
          )}
          {depositResult.status === "completed" && (
            <div className="success-banner">
              <Icon name="check-circle" size={24} />
              <span>{t("wallet.depositCompleted")}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderWithdraw = () => (
    <div className="wallet-withdraw">
      <h2>{t("wallet.withdraw")}</h2>
      <p className="wallet-subtitle">{t("wallet.withdrawSubtitle", { balance: account.balance.toFixed(2) })}</p>

      <form onSubmit={handleWithdraw} className="wallet-form">
        <div className="method-selector">
          <label>{t("wallet.selectMethod")}</label>
          <div className="method-grid">
            {withdrawalMethods.map((method) => (
              <button
                key={method.id}
                type="button"
                className={"method-card " + (selectedWithdrawalMethod === method.id ? "is-selected" : "")}
                onClick={() => {
                  setSelectedWithdrawalMethod(method.id);
                  setErrors((prev) => ({ ...prev, method: null }));
                }}
              >
                <span className="method-icon">{METHOD_ICONS[method.icon] || "💰"}</span>
                <span className="method-name">{method.name}</span>
                <span className="method-details">
                  {method.currency} · {method.network}
                  <br />
                  <small>Fee: {method.fee} {method.currency} · {method.processing_time}</small>
                </span>
              </button>
            ))}
          </div>
          {errors.method && <span className="field__error">{errors.method}</span>}
        </div>

        <div className="field">
          <label className="field__label">{t("wallet.amount")} ({selectedWithdrawalMethod ? withdrawalMethods.find(m => m.id === selectedWithdrawalMethod)?.currency || "USDT" : "USDT"})</label>
          <input
            className={"field__input " + (errors.amount ? "field__input--error" : "")}
            type="number"
            step="0.01"
            min="1"
            value={withdrawAmount}
            onChange={(e) => {
              setWithdrawAmount(e.target.value);
              setErrors((prev) => ({ ...prev, amount: null }));
            }}
            placeholder={t("wallet.amountPh")}
          />
          {errors.amount && <span className="field__error">{errors.amount}</span>}
        </div>

        <div className="field">
          <label className="field__label">{t("wallet.destination")}</label>
          <input
            className={"field__input " + (errors.destination ? "field__input--error" : "")}
            type="text"
            value={withdrawDestination}
            onChange={(e) => {
              setWithdrawDestination(e.target.value);
              setErrors((prev) => ({ ...prev, destination: null }));
            }}
            placeholder={selectedWithdrawalMethod?.startsWith("crypto") ? t("wallet.walletAddressPh") : t("wallet.bankDetailsPh")}
          />
          {errors.destination && <span className="field__error">{errors.destination}</span>}
          <span className="field__aside">{t("wallet.destinationHelp")}</span>
        </div>

        <div className="field">
          <label className="field__label">{t("wallet.twoFA")} <span className="field__aside">{t("wallet.optional")}</span></label>
          <input
            className="field__input"
            type="text"
            value={withdraw2FA}
            onChange={(e) => setWithdraw2FA(e.target.value)}
            placeholder="123456"
            maxLength={6}
          />
        </div>

        {errors.form && <p className="field__error">{errors.form}</p>}

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={walletLoading || account.balance <= 0}>
          {walletLoading ? t("wallet.processing") : t("wallet.submitWithdrawal")}
        </button>

        <p className="caption">{t("wallet.withdrawNotice")}</p>
      </form>

      {withdrawResult && (
        <div className="withdraw-result">
          <div className="success-banner">
            <Icon name="check-circle" size={24} />
            <span>{t("wallet.withdrawSubmitted")}</span>
          </div>
          <div className="withdraw-details">
            <p><strong>{t("wallet.requestId")}:</strong> #{withdrawResult.request_id}</p>
            <p><strong>{t("wallet.estimatedNet")}:</strong> {withdrawResult.estimated_net} {withdrawResult.estimated_fee > 0 ? " (fee: " + withdrawResult.estimated_fee + ")" : ""}</p>
            <p><strong>{t("wallet.processingTime")}:</strong> {withdrawResult.processing_time}</p>
            <p className="caption">{t("wallet.withdrawPendingReview")}</p>
          </div>
        </div>
      )}
    </div>
  );

  const renderHistory = () => (
    <div className="wallet-history">
      <h2>{t("wallet.history")}</h2>
      <div className="history-tabs">
        <button className={"history-tab " + (activeTab === "history" ? "is-active" : "")} onClick={() => { setActiveTab("history"); loadHistory(); }}>
          {t("wallet.deposits")}
        </button>
        <button className={"history-tab " + (activeTab === "withdrawals" ? "is-active" : "")} onClick={() => setActiveTab("withdrawals")}>
          {t("wallet.withdrawals")}
        </button>
      </div>

      {historyLoading ? (
        <div className="history-loading">{t("wallet.loading")}</div>
      ) : activeTab === "history" ? (
        <div className="history-table-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>{t("wallet.date")}</th>
                <th>{t("wallet.type")}</th>
                <th>{t("wallet.method")}</th>
                <th>{t("wallet.amount")}</th>
                <th>{t("wallet.fee")}</th>
                <th>{t("wallet.netAmount")}</th>
                <th>{t("wallet.status")}</th>
                <th>{t("wallet.txHash")}</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan={8} className="empty-state">{t("wallet.noTransactions")}</td></tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{formatDate(tx.created_at)}</td>
                    <td>{getTypeLabel(tx.type)}</td>
                    <td>{tx.method}</td>
                    <td>{tx.amount} {tx.currency}</td>
                    <td>{tx.fee} {tx.currency}</td>
                    <td>{tx.net_amount} {tx.currency}</td>
                    <td>{getStatusBadge(tx.status)}</td>
                    <td>{tx.tx_hash ? <code className="tx-hash">{tx.tx_hash.slice(0, 16)}...</code> : "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="history-table-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>{t("wallet.date")}</th>
                <th>{t("wallet.method")}</th>
                <th>{t("wallet.amount")}</th>
                <th>{t("wallet.fee")}</th>
                <th>{t("wallet.netAmount")}</th>
                <th>{t("wallet.status")}</th>
                <th>{t("wallet.destination")}</th>
              </tr>
            </thead>
            <tbody>
              {withdrawals.length === 0 ? (
                <tr><td colSpan={7} className="empty-state">{t("wallet.noWithdrawals")}</td></tr>
              ) : (
                withdrawals.map((wd) => (
                  <tr key={wd.id}>
                    <td>{formatDate(wd.created_at)}</td>
                    <td>{wd.method}</td>
                    <td>{wd.amount} {wd.currency}</td>
                    <td>{wd.fee || 0} {wd.currency}</td>
                    <td>{wd.amount - (wd.fee || 0)} {wd.currency}</td>
                    <td>{getStatusBadge(wd.status)}</td>
                    <td><code>{wd.destination.slice(0, 20)}...</code></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="wallet-page">
      <header className="wallet-header">
        <h1>{t("wallet.title")}</h1>
        <div className="wallet-mode-switcher">
          <button className={mode === "demo" ? "active" : ""} onClick={() => setMode("demo")}>{t("wallet.demo")}</button>
          <button className={mode === "real" ? "active" : ""} onClick={() => setMode("real")}>{t("wallet.real")}</button>
        </div>
      </header>

      <nav className="wallet-tabs">
        <button className={activeTab === "overview" ? "active" : ""} onClick={() => setActiveTab("overview")}>
          <Icon name="wallet" size={18} /> {t("wallet.overview")}
        </button>
        <button className={activeTab === "deposit" ? "active" : ""} onClick={() => setActiveTab("deposit")}>
          <Icon name="plus-circle" size={18} /> {t("wallet.deposit")}
        </button>
        <button className={activeTab === "withdraw" ? "active" : ""} onClick={() => setActiveTab("withdraw")} disabled={account.balance <= 0 && mode === "real"}>
          <Icon name="minus-circle" size={18} /> {t("wallet.withdraw")}
        </button>
        <button className={activeTab === "history" ? "active" : ""} onClick={() => setActiveTab("history")}>
          <Icon name="history" size={18} /> {t("wallet.history")}
        </button>
      </nav>

      <main className="wallet-content">
        {activeTab === "overview" && renderOverview()}
        {activeTab === "deposit" && renderDeposit()}
        {activeTab === "withdraw" && renderWithdraw()}
        {activeTab === "history" && renderHistory()}
        {activeTab === "withdrawals" && renderHistory()}
      </main>
    </div>
  );
}

export default Wallet;
