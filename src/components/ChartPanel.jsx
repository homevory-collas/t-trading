// Cột giữa: mã + giá, chọn khoảng thời gian, bật/tắt đường (MA/EMA/BB/RSI/MACD), chọn chiến lược, chart
import { useState } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import { getInstrument, formatPrice } from "../services/priceApi.js";
import { STRATEGIES, CHART_LINES } from "../services/strategies.js";
import PriceChart from "./PriceChart.jsx";
import Delta from "./Delta.jsx";

const RANGES = [
  { label: "1m", points: 60 },
  { label: "2m", points: 120 },
  { label: "5m", points: 300 },
  { label: "10m", points: 600 },
];

function ChartPanel({ prices, now }) {
  const { t } = useLanguage();
  const { symbol, lines, toggleLine, strategyId, applyStrategy } = useTrading();
  const { account } = useAccount();
  const [range, setRange] = useState(120);

  const inst = getInstrument(symbol);
  const p = prices[symbol];

  // Đánh dấu giá vào lệnh của các lệnh đang mở trên mã này
  const marks = [
    ...account.contracts
      .filter((c) => c.symbol === symbol)
      .map((c) => ({ id: c.id, price: c.entry, direction: c.direction, label: c.direction === "up" ? "▲ Up" : "▼ Down", expiresAt: c.expiresAt })),
    ...account.positions
      .filter((pos) => pos.symbol === symbol)
      .map((pos) => ({ id: pos.id, price: pos.entry, direction: pos.side, label: pos.side === "buy" ? "Buy" : "Sell" })),
  ];

  return (
    <div className="chart-panel">
      <div className="chart-panel__head">
        <div className="chart-panel__quote">
          <span className="chart-panel__symbol">{symbol}</span>
          <span className="chart-panel__price">{formatPrice(symbol, p.price)}</span>
          <Delta value={p.change} />
          <span className="caption">{inst.name}</span>
        </div>
        <div className="chips" role="group" aria-label={t("hub.zoom")}>
          {RANGES.map((r) => (
            <button key={r.label} type="button" className={`chip chip--mono ${range === r.points ? "is-active" : ""}`} onClick={() => setRange(r.points)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-panel__tools">
        <span className="caption">{t("hub.lines")}</span>
        <div className="chips">
          {CHART_LINES.map((l) => (
            <button key={l.id} type="button" aria-pressed={lines.includes(l.id)} className={`chip line-chip ${lines.includes(l.id) ? "is-active" : ""}`} onClick={() => toggleLine(l.id)}>
              <span className="line-chip__swatch" style={{ backgroundColor: l.color }} aria-hidden="true" />
              {l.name}
            </button>
          ))}
        </div>
        <label className="chart-panel__strategy">
          <span className="caption">{t("hub.strategy")}</span>
          <select value={strategyId} onChange={(e) => applyStrategy(e.target.value)}>
            {STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <PriceChart symbol={symbol} history={p.history} visible={range} lines={lines} marks={marks} now={now} />
    </div>
  );
}

export default ChartPanel;
