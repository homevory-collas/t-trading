import { apiRequest, hasApi } from "./apiClient.js";

const adminApi = hasApi ? {
  // Dashboard
  getOverview: () => apiRequest("/admin/dashboard/overview"),

  // Forex Analytics
  getForexSummary: () => apiRequest("/admin/analytics/forex/summary"),
  getForexProducts: () => apiRequest("/admin/analytics/forex/products"),
  getForexTimeframes: () => apiRequest("/admin/analytics/forex/timeframes"),

  // MT5 Analytics
  getMt5Summary: () => apiRequest("/admin/analytics/mt5/summary"),
  getMt5Products: () => apiRequest("/admin/analytics/mt5/products"),
  getMt5ContractTypes: () => apiRequest("/admin/analytics/mt5/contract-types"),

  // Users
  getUsers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/admin/users?${q}`);
  },
  getUserDetail: (id) => apiRequest(`/admin/users/${id}`),

  // Traffic & Affiliate
  getTrafficSummary: () => apiRequest("/admin/traffic/summary"),
  getTrafficSources: () => apiRequest("/admin/traffic/sources"),
  getAffiliates: () => apiRequest("/admin/affiliates"),
  getAffiliatePerformance: () => apiRequest("/admin/affiliates/performance"),

  // Security
  getSecurityLogs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiRequest(`/admin/security/logs?${q}`);
  },
  getSecurityPolicy: () => apiRequest("/admin/security/policy"),

  // AI Agents
  getAgents: () => apiRequest("/admin/agents"),
  getAgentMetrics: (id, days = 30) => apiRequest(`/admin/agents/${id}/metrics?days=${days}`),
  getAgentTraining: (id, limit = 50) => apiRequest(`/admin/agents/${id}/training?limit=${limit}`),
  getAgentsSummary: () => apiRequest("/admin/agents/summary"),
} : {
  getOverview: () => Promise.resolve({}),
  getForexSummary: () => Promise.resolve({}),
  getForexProducts: () => Promise.resolve([]),
  getForexTimeframes: () => Promise.resolve([]),
  getMt5Summary: () => Promise.resolve({}),
  getMt5Products: () => Promise.resolve([]),
  getMt5ContractTypes: () => Promise.resolve([]),
  getUsers: () => Promise.resolve([]),
  getUserDetail: () => Promise.resolve({}),
  getTrafficSummary: () => Promise.resolve({}),
  getTrafficSources: () => Promise.resolve([]),
  getAffiliates: () => Promise.resolve([]),
  getAffiliatePerformance: () => Promise.resolve([]),
  getSecurityLogs: () => Promise.resolve([]),
  getSecurityPolicy: () => Promise.resolve({}),
  getAgents: () => Promise.resolve([]),
  getAgentMetrics: () => Promise.resolve([]),
  getAgentTraining: () => Promise.resolve([]),
  getAgentsSummary: () => Promise.resolve({}),
};

export default adminApi;