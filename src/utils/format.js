// Formatting utilities
export const formatNumber = (num) => {
  if (num == null) return "-";
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(num);
};
export const formatCurrency = (num) => {
  if (num == null) return "-";
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(num);
};
export const formatPercent = (num) => {
  if (num == null) return "-";
  return `${(num * 100).toFixed(2)}%`;
};
export const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};
