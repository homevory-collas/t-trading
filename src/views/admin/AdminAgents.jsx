import { useEffect, useState, useMemo } from "react";
import { useTabs } from "../../hooks/useTabs.jsx";
import adminApi from "../../services/adminApi.js";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { formatNumber, formatCurrency, formatPercent, formatDate } from "../../utils/format.js";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const TABS = [
  { key: "summary", label: "summary" },
  { key: "list", label: "agents_list" },
  { key: "metrics", label: "daily_metrics" },
  { key: "training", label: "training_logs" },
];

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"];

function SummaryCharts({ summary }) {
  if (!summary) return null;

  const dailyData = [
    { name: t("daily_tasks"), value: summary.daily_tasks, color: COLORS[0] },
    { name: t("daily_customers"), value: summary.daily_customers, color: COLORS[1] },
    { name: t("daily_chat_sessions"), value: summary.daily_chat_sessions, color: COLORS[2] },
    { name: t("active_traders"), value: summary.daily_active_traders || 0, color: COLORS[3] },
  ];

  const performanceData = [
    { name: t("attributed_volume"), value: summary.daily_attributed_volume },
    { name: t("attributed_profit"), value: summary.daily_attributed_profit },
    { name: t("commission_earned"), value: summary.daily_commission },
  ];

  const trustData = [
    { name: t("trust_score"), value: summary.avg_trust_score },
    { name: t("satisfaction_rating"), value: summary.avg_satisfaction_rating || 0 },
    { name: t("accuracy_score"), value: (summary.avg_accuracy || 0) * 100 },
  ];

  return (
    <div className="charts-grid">
      <div className="chart-card">
        <h4>{t("daily_activity")}</h4>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip formatter={(v) => [formatNumber(v), ""]} />
            <Legend />
            <Bar dataKey="value" name={t("count")}>
              {dailyData.map((_, i) => <Cell key={`cell-${i}`} fill={COLORS[i]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h4>{t("daily_performance")}</h4>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={performanceData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              fill="#8884D8"
              dataKey="value"
              nameKey="name"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
            >
              {performanceData.map((_, i) => <Cell key={`cell-${i}`} fill={COLORS[i]} />)}
            </Pie>
            <Tooltip formatter={(v) => [formatCurrency(v), ""]} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h4>{t("quality_metrics")}</h4>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={trustData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(v) => [v.toFixed(1), ""]} />
            <Bar dataKey="value" fill="#00C49F" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function MetricCharts({ metrics }) {
  if (!metrics?.length) return null;

  const chartData = metrics.slice().reverse().map((m) => ({
    date: formatDate(m.date),
    tasks: m.tasks_completed,
    customers: m.customers_served,
    chatSessions: m.chat_sessions,
    chatMessages: m.chat_messages,
    activeTraders: m.active_traders,
    trustScore: m.trust_score,
    satisfaction: m.satisfaction_rating,
    workHours: m.actual_work_hours,
    tokens: m.tokens_consumed,
    tokenCost: m.tokens_cost_usd,
    accuracy: m.accuracy_score * 100,
    volume: m.attributed_volume,
    profit: m.attributed_profit,
    commission: m.commission_earned,
  }));

  return (
    <div className="charts-grid">
      <div className="chart-card wide">
        <h4>{t("daily_work_volume")}</h4>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="tasks" stroke={COLORS[0]} name={t("tasks_completed")} />
            <Line type="monotone" dataKey="customers" stroke={COLORS[1]} name={t("customers_served")} />
            <Line type="monotone" dataKey="chatSessions" stroke={COLORS[2]} name={t("chat_sessions")} />
            <Line type="monotone" dataKey="activeTraders" stroke={COLORS[3]} name={t("active_traders")} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card wide">
        <h4>{t("chat_activity")}</h4>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Area type="monotone" dataKey="chatMessages" stroke={COLORS[4]} fill={COLORS[4]} fillOpacity={0.3} name={t("chat_messages")} />
            <Area type="monotone" dataKey="chatSessions" stroke={COLORS[5]} fill={COLORS[5]} fillOpacity={0.3} name={t("chat_sessions")} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h4>{t("trust_satisfaction")}</h4>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="trustScore" stroke={COLORS[0]} name={t("trust_score")} />
            <Line type="monotone" dataKey="satisfaction" stroke={COLORS[1]} name={t("satisfaction_rating")} />
            <Line type="monotone" dataKey="accuracy" stroke={COLORS[2]} name={t("accuracy_score")} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h4>{t("token_usage")}</h4>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="tokens" stroke={COLORS[3]} name={t("tokens_consumed")} />
            <Line type="monotone" dataKey="tokenCost" stroke={COLORS[4]} name={t("tokens_cost_usd")} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card wide">
        <h4>{t("financial_attribution")}</h4>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip formatter={(v) => [formatCurrency(v), ""]} />
            <Legend />
            <Area type="monotone" dataKey="volume" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.2} name={t("attributed_volume")} />
            <Area type="monotone" dataKey="profit" stroke={COLORS[1]} fill={COLORS[1]} fillOpacity={0.2} name={t("attributed_profit")} />
            <Area type="monotone" dataKey="commission" stroke={COLORS[2]} fill={COLORS[2]} fillOpacity={0.2} name={t("commission_earned")} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function AdminAgents() {
  const { t } = useLanguage();
  const { activeTab, setActiveTab } = useTabs(TABS, "summary");
  const [summary, setSummary] = useState(null);
  const [agents, setAgents] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [training, setTraining] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      adminApi.getAgentsSummary(),
      adminApi.getAgents(),
    ]).then(([s, a]) => {
      if (mounted) {
        setSummary(s);
        setAgents(a);
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (selectedAgent) {
      adminApi.getAgentMetrics(selectedAgent.id, 30).then(setMetrics);
      adminApi.getAgentTraining(selectedAgent.id, 50).then(setTraining);
    }
  }, [selectedAgent]);

  if (loading) return <div className="loading">{t("loading")}...</div>;

  const renderSummary = () => (
    <div>
      <div className="stats-grid">
        {[
          { label: "total_agents", value: summary?.total_agents, format: formatNumber },
          { label: "daily_tasks", value: summary?.daily_tasks, format: formatNumber },
          { label: "daily_customers", value: summary?.daily_customers, format: formatNumber },
          { label: "daily_chat_sessions", value: summary?.daily_chat_sessions, format: formatNumber },
          { label: "daily_tokens", value: summary?.daily_tokens, format: formatNumber },
          { label: "daily_tokens_cost_usd", value: summary?.daily_tokens_cost_usd, format: formatCurrency },
          { label: "avg_trust_score", value: summary?.avg_trust_score, format: (v) => v.toFixed(1) },
          { label: "avg_accuracy", value: summary?.avg_accuracy, format: (v) => formatPercent(v) },
          { label: "daily_attributed_volume", value: summary?.daily_attributed_volume, format: formatCurrency },
          { label: "daily_attributed_profit", value: summary?.daily_attributed_profit, format: formatCurrency },
          { label: "daily_commission", value: summary?.daily_commission, format: formatCurrency },
        ].map((item, i) => (
          <div key={i} className="stat-card">
            <div className="stat-label">{t(item.label)}</div>
            <div className="stat-value">{item.format(item.value)}</div>
          </div>
        ))}
      </div>
      <SummaryCharts summary={summary} />
    </div>
  );

  const renderList = () => (
    <div className="table-responsive">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("id")}</th>
            <th>{t("name")}</th>
            <th>{t("user_id")}</th>
            <th>{t("description")}</th>
            <th>{t("created_at")}</th>
            <th>{t("actions")}</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((agent, i) => (
            <tr key={agent.id}>
              <td>{agent.id}</td>
              <td><strong>{agent.name}</strong></td>
              <td>{agent.user_id}</td>
              <td>{agent.description || "-"}</td>
              <td>{formatDate(agent.created_at)}</td>
              <td>
                <button className="btn-icon" onClick={() => setSelectedAgent(agent)}>
                  {t("view_metrics")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderMetrics = () => (
    <div>
      {selectedAgent ? (
        <div>
          <div className="agent-selector">
            <h3>{t("agent")}: {selectedAgent.name}</h3>
          </div>
          <MetricCharts metrics={metrics} />
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t("date")}</th>
                  <th>{t("tasks_completed")}</th>
                  <th>{t("customers_served")}</th>
                  <th>{t("chat_sessions")}</th>
                  <th>{t("chat_messages")}</th>
                  <th>{t("active_traders")}</th>
                  <th>{t("trust_score")}</th>
                  <th>{t("satisfaction_rating")}</th>
                  <th>{t("actual_work_hours")}</th>
                  <th>{t("tokens_consumed")}</th>
                  <th>{t("tokens_cost_usd")}</th>
                  <th>{t("accuracy_score")}</th>
                  <th>{t("attributed_volume")}</th>
                  <th>{t("attributed_profit")}</th>
                  <th>{t("commission_earned")}</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((m, i) => (
                  <tr key={m.id}>
                    <td>{formatDate(m.date)}</td>
                    <td>{formatNumber(m.tasks_completed)}</td>
                    <td>{formatNumber(m.customers_served)}</td>
                    <td>{formatNumber(m.chat_sessions)}</td>
                    <td>{formatNumber(m.chat_messages)}</td>
                    <td>{formatNumber(m.active_traders)}</td>
                    <td>{m.trust_score.toFixed(1)}</td>
                    <td>{m.satisfaction_rating.toFixed(1)}</td>
                    <td>{m.actual_work_hours.toFixed(1)}</td>
                    <td>{formatNumber(m.tokens_consumed)}</td>
                    <td>{formatCurrency(m.tokens_cost_usd)}</td>
                    <td>{formatPercent(m.accuracy_score)}</td>
                    <td>{formatCurrency(m.attributed_volume)}</td>
                    <td>{formatCurrency(m.attributed_profit)}</td>
                    <td>{formatCurrency(m.commission_earned)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          {t("select_agent_prompt")}
        </div>
      )}
    </div>
  );

  const renderTraining = () => (
    <div>
      {selectedAgent ? (
        <div>
          <div className="agent-selector">
            <h3>{t("agent")}: {selectedAgent.name}</h3>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t("model_version")}</th>
                  <th>{t("training_type")}</th>
                  <th>{t("dataset_size")}</th>
                  <th>{t("training_hours")}</th>
                  <th>{t("gpu_hours")}</th>
                  <th>{t("cost_usd")}</th>
                  <th>{t("metrics_before")}</th>
                  <th>{t("metrics_after")}</th>
                  <th>{t("status")}</th>
                  <th>{t("started_at")}</th>
                  <th>{t("completed_at")}</th>
                </tr>
              </thead>
              <tbody>
                {training.map((log, i) => (
                  <tr key={log.id}>
                    <td>{log.model_version}</td>
                    <td>{log.training_type}</td>
                    <td>{formatNumber(log.dataset_size)}</td>
                    <td>{log.training_hours.toFixed(1)}</td>
                    <td>{log.gpu_hours.toFixed(1)}</td>
                    <td>{formatCurrency(log.cost_usd)}</td>
                    <td>{JSON.stringify(log.metrics_before)}</td>
                    <td>{JSON.stringify(log.metrics_after)}</td>
                    <td><span className={`status-badge ${log.status}`}>{log.status}</span></td>
                    <td>{formatDate(log.started_at)}</td>
                    <td>{log.completed_at ? formatDate(log.completed_at) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          {t("select_agent_prompt")}
        </div>
      )}
    </div>
  );

  return (
    <div className="admin-page">
      <div className="page-header">
        <h2>{t("ai_agents")}</h2>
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
        {activeTab === "list" && renderList()}
        {activeTab === "metrics" && renderMetrics()}
        {activeTab === "training" && renderTraining()}
      </div>
    </div>
  );
}