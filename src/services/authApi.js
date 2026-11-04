// Đăng ký / đăng nhập.
// Có VITE_API_URL → gọi backend: POST /auth/register, POST /auth/login (xem docs/API.md).
// Chưa có → đăng nhập giả lập ngay trên trình duyệt để chạy thử giao diện.
import { apiRequest, hasApi } from "./apiClient.js";

export function register({ email, password, referral }) {
  if (!hasApi) return Promise.resolve({ user: { email }, token: null });
  return apiRequest("/auth/register", { method: "POST", body: { email, password, referral: referral || null } });
}

export function login({ email, password }) {
  if (!hasApi) return Promise.resolve({ user: { email }, token: null });
  return apiRequest("/auth/login", { method: "POST", body: { email, password } });
}
