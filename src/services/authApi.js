// Đăng ký / đăng nhập.
// Có VITE_API_URL → gọi backend: POST /auth/register, POST /auth/login (xem docs/API.md).
// Chưa có → đăng nhập giả lập ngay trên trình duyệt để chạy thử giao diện.
import { apiRequest, hasApi } from "./apiClient.js";

export function register({ email, password, referral, country, phone }) {
  if (!hasApi) return Promise.resolve({ user: { email }, token: null });
  return apiRequest("/auth/register", { method: "POST", body: { email, password, referral: referral || null, country, phone } });
}

export function login({ email, password }) {
  if (!hasApi) return Promise.resolve({ user: { email }, token: null });
  return apiRequest("/auth/login", { method: "POST", body: { email, password } });
}

export function fetchProfile(token) {
  if (!hasApi) return Promise.resolve(null);
  return apiRequest("/auth/me", { token });
}

// ============================================================
// Wallet / Payment API
// ============================================================

export function getDepositMethods() {
  if (!hasApi) return Promise.resolve({
    methods: [
      { id: "crypto_usdt_trc20", name: "USDT (TRC-20)", currency: "USDT", network: "TRC-20", min_amount: 10, max_amount: 50000, fee: 0, processing_time: "Instant", icon: "tron" },
      { id: "crypto_usdt_erc20", name: "USDT (ERC-20)", currency: "USDT", network: "ERC-20", min_amount: 20, max_amount: 50000, fee: 5, processing_time: "5-30 min", icon: "ethereum" },
      { id: "crypto_btc", name: "Bitcoin (BTC)", currency: "BTC", network: "BTC", min_amount: 0.0005, max_amount: 10, fee: 0.0001, processing_time: "10-60 min", icon: "bitcoin" },
      { id: "visa_mastercard", name: "Visa / Mastercard", currency: "USD", network: "card", min_amount: 10, max_amount: 5000, fee: 2.5, processing_time: "Instant", icon: "card" },
      { id: "bank_transfer", name: "Bank Transfer", currency: "USD", network: "bank", min_amount: 100, max_amount: 100000, fee: 15, processing_time: "1-3 business days", icon: "bank" },
    ]
  });
  return apiRequest("/wallet/deposit/methods");
}

export function getWithdrawalMethods() {
  if (!hasApi) return Promise.resolve({
    methods: [
      { id: "crypto_usdt_trc20", name: "USDT (TRC-20)", currency: "USDT", network: "TRC-20", min_amount: 10, max_amount: 50000, fee: 1, processing_time: "Instant - 1 hour", icon: "tron" },
      { id: "crypto_usdt_erc20", name: "USDT (ERC-20)", currency: "USDT", network: "ERC-20", min_amount: 20, max_amount: 50000, fee: 10, processing_time: "5-30 min", icon: "ethereum" },
      { id: "crypto_btc", name: "Bitcoin (BTC)", currency: "BTC", network: "BTC", min_amount: 0.0005, max_amount: 10, fee: 0.0002, processing_time: "10-60 min", icon: "bitcoin" },
      { id: "bank_transfer", name: "Bank Transfer", currency: "USD", network: "bank", min_amount: 100, max_amount: 100000, fee: 25, processing_time: "1-3 business days", icon: "bank" },
    ]
  });
  return apiRequest("/wallet/withdraw/methods");
}

export function createDeposit(data) {
  if (!hasApi) return Promise.resolve({ payment_id: 1, status: "pending", address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", qr_code: null, expires_at: new Date(Date.now() + 86400000).toISOString() });
  return apiRequest("/wallet/deposit", { method: "POST", body: data });
}

export function simulateDeposit(paymentId) {
  if (!hasApi) return Promise.resolve({ status: "success", new_balance: 1000, tx_hash: "sim_demo123" });
  return apiRequest(`/wallet/deposit/simulate/${paymentId}`, { method: "POST" });
}

export function createWithdrawal(data) {
  if (!hasApi) return Promise.resolve({ request_id: 1, status: "pending", message: "Withdrawal request submitted", estimated_fee: 1, estimated_net: 99, processing_time: "Instant - 1 hour" });
  return apiRequest("/wallet/withdraw", { method: "POST", body: data });
}

export function getTransactionHistory(params = {}) {
  if (!hasApi) return Promise.resolve([]);
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/wallet/history?${query}`);
}

export function getWithdrawalHistory(params = {}) {
  if (!hasApi) return Promise.resolve([]);
  const query = new URLSearchParams(params).toString();
  return apiRequest(`/wallet/withdraw/history?${query}`);
}

export function getWalletBalance() {
  if (!hasApi) return Promise.resolve({ balance_demo: 5000, balance_real: 0, currency: "USD" });
  return apiRequest("/wallet/balance");
}
