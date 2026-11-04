// Biến động có dấu + mũi tên + màu Up/Down
import "./Delta.css";

function Delta({ value, suffix = "%", digits = 2 }) {
  if (value == null || Number.isNaN(value)) return <span className="delta">—</span>;
  const dir = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const arrow = dir === "up" ? "▲" : dir === "down" ? "▼" : "";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return (
    <span className={`delta delta--${dir}`}>
      {arrow && <span aria-hidden="true">{arrow}</span>}
      {sign}
      {Math.abs(value).toFixed(digits)}
      {suffix}
    </span>
  );
}

export default Delta;
