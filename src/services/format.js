// Định dạng số tiền và thời gian dùng chung

export function money(value, currency = "USD") {
  if (value == null || Number.isNaN(value)) return "—";
  const sign = value < 0 ? "−" : "";
  return `${sign}${currency} ${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function signedMoney(value, currency = "USD") {
  if (value == null || Number.isNaN(value)) return "—";
  if (value === 0) return money(0, currency);
  return value > 0 ? `+${money(value, currency)}` : money(value, currency);
}

// 75000 ms → "01:15"
export function countdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function timeOfDay(timestamp) {
  return new Date(timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

// Thời hạn Fixed-Time: 15s, 30s, 60s, 90s, 120s, 5, 10, 15, 30, 60 phút
export const EXPIRIES = [
  { label: "15s", sec: 15 },
  { label: "30s", sec: 30 },
  { label: "60s", sec: 60 },
  { label: "90s", sec: 90 },
  { label: "120s", sec: 120 },
  { label: "5m", sec: 300 },
  { label: "10m", sec: 600 },
  { label: "15m", sec: 900 },
  { label: "30m", sec: 1800 },
  { label: "60m", sec: 3600 },
];
