// Chart giá vẽ bằng SVG + các đường MA 20/50/200, EMA, Bollinger (khung chính)
// và RSI, MACD, Volume (khung phụ bên dưới). Đánh dấu giá vào lệnh của lệnh đang mở.
import { useMemo } from "react";
import { sma, ema, bollinger, rsi, macd } from "../services/indicators.js";
import { formatPrice } from "../services/priceApi.js";
import { countdown } from "../services/format.js";
import "./PriceChart.css";

const W = 800;
const MAIN_H = 320;
const SUB_H = 90;
const PAD_R = 72; // chỗ cho nhãn giá bên phải

// Biến mảng giá trị thành chuỗi tọa độ cho <polyline>
function toPoints(values, x, y) {
  let d = "";
  values.forEach((v, i) => {
    if (v == null) return;
    d += `${x(i).toFixed(1)},${y(v).toFixed(1)} `;
  });
  return d.trim();
}

function PriceChart({ symbol, history, visible = 120, lines = [], marks = [], now }) {
  const data = useMemo(() => {
    const n = Math.min(visible, history.length);
    const start = history.length - n;
    const slice = (arr) => arr.slice(start);

    const series = {
      price: slice(history),
      ma20: lines.includes("ma20") ? slice(sma(history, 20)) : null,
      ma50: lines.includes("ma50") ? slice(sma(history, 50)) : null,
      ma200: lines.includes("ma200") ? slice(sma(history, 200)) : null,
      ema9: lines.includes("ema") ? slice(ema(history, 9)) : null,
      ema21: lines.includes("ema") ? slice(ema(history, 21)) : null,
      bb: lines.includes("bb") ? (() => {
        const b = bollinger(history, 20, 2);
        return { upper: slice(b.upper), lower: slice(b.lower), mid: slice(b.mid) };
      })() : null,
      rsi: lines.includes("rsi") ? slice(rsi(history, 14)) : null,
      macd: lines.includes("macd") ? (() => {
        const m = macd(history);
        return { line: slice(m.line), signal: slice(m.signal), hist: slice(m.hist) };
      })() : null,
      vol: lines.includes("vol") ? slice(history.map((v, i) => (i === 0 ? 0 : Math.abs(v - history[i - 1])))) : null,
    };

    // Khoảng giá để co giãn trục Y
    const all = [...series.price];
    ["ma20", "ma50", "ma200", "ema9", "ema21"].forEach((k) => series[k] && all.push(...series[k].filter((v) => v != null)));
    if (series.bb) all.push(...series.bb.upper.filter((v) => v != null), ...series.bb.lower.filter((v) => v != null));
    marks.forEach((m) => all.push(m.price));
    const min = all.length ? Math.min(...all) : 0;
    const max = all.length ? Math.max(...all) : 0;
    // Giá phẳng (max === min) hoặc bằng 0 → padding tối thiểu 1 để tránh chia cho 0
    const padding = (max - min) * 0.08 || Math.abs(max) * 0.001 || 1;

    return { n: series.price.length, series, min: min - padding, max: max + padding };
  }, [history, visible, lines, marks]);

  const { n, series, min, max } = data;
  const x = (i) => (i / Math.max(n - 1, 1)) * (W - PAD_R);
  const y = (v) => MAIN_H - ((v - min) / (max - min)) * MAIN_H;
  const last = series.price[n - 1];
  const first = series.price[0];
  const rising = last >= first;

  const subPanels = ["rsi", "macd", "vol"].filter((k) => series[k]);
  const totalH = MAIN_H + subPanels.length * (SUB_H + 12);

  const areaPoints = `0,${MAIN_H} ${toPoints(series.price, x, y)} ${x(n - 1)},${MAIN_H}`;
  const gridValues = [0.2, 0.4, 0.6, 0.8].map((f) => min + (max - min) * f);

  return (
    <div className="price-chart">
      <svg viewBox={`0 0 ${W} ${totalH}`} className="price-chart__svg" role="img" aria-label={`${symbol} price chart`}>
        <defs>
          <linearGradient id="pc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8eddc0" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8eddc0" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Lưới + nhãn giá */}
        {gridValues.map((v) => (
          <g key={v}>
            <line x1="0" x2={W - PAD_R} y1={y(v)} y2={y(v)} className="pc-grid" />
            <text x={W - PAD_R + 8} y={y(v) + 4} className="pc-axis">
              {formatPrice(symbol, v)}
            </text>
          </g>
        ))}

        {/* Bollinger */}
        {series.bb && (
          <>
            <polyline points={toPoints(series.bb.upper, x, y)} className="pc-line pc-line--bb" />
            <polyline points={toPoints(series.bb.lower, x, y)} className="pc-line pc-line--bb" />
          </>
        )}

        {/* Vùng + đường giá */}
        <polygon points={areaPoints} fill="url(#pc-area)" />
        <polyline points={toPoints(series.price, x, y)} className="pc-line pc-line--price" />

        {/* MA / EMA */}
        {series.ma200 && <polyline points={toPoints(series.ma200, x, y)} className="pc-line pc-line--ma200" />}
        {series.ma50 && <polyline points={toPoints(series.ma50, x, y)} className="pc-line pc-line--ma50" />}
        {series.ma20 && <polyline points={toPoints(series.ma20, x, y)} className="pc-line pc-line--ma20" />}
        {series.ema21 && <polyline points={toPoints(series.ema21, x, y)} className="pc-line pc-line--ema" />}
        {series.ema9 && <polyline points={toPoints(series.ema9, x, y)} className="pc-line pc-line--ema pc-line--thin" />}

        {/* Giá vào lệnh của các lệnh đang mở */}
        {marks.map((m) => (
          <g key={m.id}>
            <line x1="0" x2={W - PAD_R} y1={y(m.price)} y2={y(m.price)} className={`pc-entry pc-entry--${m.direction}`} />
            <text x="6" y={y(m.price) - 6} className={`pc-entry-label pc-entry-label--${m.direction}`}>
              {m.label} {formatPrice(symbol, m.price)}
              {m.expiresAt ? ` · ${countdown(m.expiresAt - now)}` : ""}
            </text>
          </g>
        ))}

        {/* Giá hiện tại */}
        <circle cx={x(n - 1)} cy={y(last)} r="4" className={rising ? "pc-dot pc-dot--up" : "pc-dot pc-dot--down"} />
        <rect x={W - PAD_R + 2} y={y(last) - 10} width={PAD_R - 4} height="20" rx="4" className="pc-price-tag" />
        <text x={W - PAD_R + 8} y={y(last) + 4} className="pc-price-text">
          {formatPrice(symbol, last)}
        </text>

        {/* Khung phụ: RSI / MACD / Volume */}
        {subPanels.map((key, idx) => {
          const top = MAIN_H + 12 + idx * (SUB_H + 12);
          if (key === "rsi") {
            const yr = (v) => top + SUB_H - (v / 100) * SUB_H;
            return (
              <g key={key}>
                <rect x="0" y={top} width={W - PAD_R} height={SUB_H} className="pc-sub-bg" />
                <line x1="0" x2={W - PAD_R} y1={yr(70)} y2={yr(70)} className="pc-grid" />
                <line x1="0" x2={W - PAD_R} y1={yr(30)} y2={yr(30)} className="pc-grid" />
                <polyline points={toPoints(series.rsi, x, yr)} className="pc-line pc-line--rsi" />
                <text x={W - PAD_R + 8} y={top + 14} className="pc-axis">RSI 14</text>
              </g>
            );
          }
          if (key === "macd") {
            const vals = [...series.macd.line, ...series.macd.signal, ...series.macd.hist].filter((v) => v != null);
            const m = Math.max(...vals.map(Math.abs), 1e-9);
            const ym = (v) => top + SUB_H / 2 - (v / m) * (SUB_H / 2);
            const barW = (W - PAD_R) / n;
            return (
              <g key={key}>
                <rect x="0" y={top} width={W - PAD_R} height={SUB_H} className="pc-sub-bg" />
                {series.macd.hist.map((v, i) =>
                  v == null ? null : (
                    <rect key={i} x={x(i) - barW / 2} y={Math.min(ym(v), ym(0))} width={Math.max(barW - 1, 1)} height={Math.abs(ym(v) - ym(0))} className={v >= 0 ? "pc-bar--up" : "pc-bar--down"} />
                  )
                )}
                <polyline points={toPoints(series.macd.line, x, ym)} className="pc-line pc-line--macd" />
                <polyline points={toPoints(series.macd.signal, x, ym)} className="pc-line pc-line--signal" />
                <text x={W - PAD_R + 8} y={top + 14} className="pc-axis">MACD</text>
              </g>
            );
          }
          const vmax = Math.max(...series.vol, 1e-9);
          const barW = (W - PAD_R) / n;
          return (
            <g key={key}>
              <rect x="0" y={top} width={W - PAD_R} height={SUB_H} className="pc-sub-bg" />
              {series.vol.map((v, i) => (
                <rect key={i} x={x(i) - barW / 2} y={top + SUB_H - (v / vmax) * SUB_H} width={Math.max(barW - 1, 1)} height={(v / vmax) * SUB_H} className={i > 0 && series.price[i] >= series.price[i - 1] ? "pc-bar--up" : "pc-bar--down"} />
              ))}
              <text x={W - PAD_R + 8} y={top + 14} className="pc-axis">Volume</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default PriceChart;
