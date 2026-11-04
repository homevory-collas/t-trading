// Gọi API backend (Node.js / Golang / Python FastAPI) — mọi service dùng chung hàm này.
// Địa chỉ đặt trong .env: VITE_API_URL=https://api.t-trading.com
// Backend trả về JSON. Lỗi HTTP được ném ra để nơi gọi .catch() xử lý.

const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export const hasApi = Boolean(BASE_URL);

export function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "include",
  }).then((res) => {
    if (!res.ok) {
      return res
        .json()
        .catch(() => ({}))
        .then((data) => {
          const error = new Error(data.message || `HTTP ${res.status}`);
          error.status = res.status;
          throw error;
        });
    }
    return res.status === 204 ? null : res.json();
  });
}
