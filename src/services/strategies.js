// 15 chiến lược giao dịch và các đường chart đi kèm.
// Mô tả từng chiến lược nằm trong locales (strategy.desc.<id>) để đổi ngôn ngữ.

export const STRATEGY_GROUPS = ["time", "signal", "auto"];

export const STRATEGIES = [
  { id: "scalp", group: "time", name: "Scalping", timeframe: "15s–5m", risk: "hi", lines: ["ema", "vol"] },
  { id: "day", group: "time", name: "Day trading", timeframe: "5m–1h", risk: "std", lines: ["ma20", "ma50", "rsi"] },
  { id: "swing", group: "time", name: "Swing trading", timeframe: "4h–1D", risk: "std", lines: ["ma50", "ma200", "rsi"] },
  { id: "pos", group: "time", name: "Position trading", timeframe: "1D–1W", risk: "std", lines: ["ma200", "macd"] },
  { id: "trend", group: "signal", name: "Trend following", timeframe: "1h–1D", risk: "std", lines: ["ma20", "ma50", "ma200", "macd"] },
  { id: "brk", group: "signal", name: "Breakout", timeframe: "15m–4h", risk: "std", lines: ["bb", "vol"] },
  { id: "range", group: "signal", name: "Range trading", timeframe: "15m–1h", risk: "std", lines: ["rsi", "bb"] },
  { id: "pa", group: "signal", name: "Price action", timeframe: "Any", risk: "std", lines: [] },
  { id: "news", group: "signal", name: "News trading", timeframe: "1m–15m", risk: "hi", lines: ["vol"] },
  { id: "carry", group: "signal", name: "Carry trade", timeframe: "1D+", risk: "std", lines: ["ma200"] },
  { id: "algo", group: "auto", name: "Algorithmic", timeframe: "Any", risk: "std", lines: ["ma20", "rsi"] },
  { id: "grid", group: "auto", name: "Grid", timeframe: "5m–1h", risk: "hi", lines: ["bb"] },
  { id: "mart", group: "auto", name: "Martingale", timeframe: "Any", risk: "max", lines: [] },
  { id: "hedge", group: "auto", name: "Hedging", timeframe: "Any", risk: "std", lines: ["ma50"] },
  { id: "copy", group: "auto", name: "Copy trading", timeframe: "—", risk: "std", lines: [] },
];

// Các đường có thể bật trên chart. panel: "main" vẽ đè lên giá, "sub" vẽ ở khung dưới.
export const CHART_LINES = [
  { id: "ma20", name: "MA 20", sub: "Moving average · fast", color: "var(--mint)", panel: "main" },
  { id: "ma50", name: "MA 50", sub: "Moving average · medium", color: "var(--jade)", panel: "main" },
  { id: "ma200", name: "MA 200", sub: "Moving average · slow", color: "var(--sage)", panel: "main" },
  { id: "ema", name: "EMA 9 / 21", sub: "Exponential moving averages", color: "var(--ink-2)", panel: "main" },
  { id: "bb", name: "Bollinger Bands", sub: "20 periods · 2 deviations", color: "var(--ink-faint)", panel: "main" },
  { id: "rsi", name: "RSI 14", sub: "Panel under the chart", color: "var(--warn)", panel: "sub" },
  { id: "macd", name: "MACD 12 / 26 / 9", sub: "Panel under the chart", color: "var(--line-strong)", panel: "sub" },
  { id: "vol", name: "Volume", sub: "Bars under the chart", color: "var(--surface-4)", panel: "sub" },
];

export function getStrategy(id) {
  return STRATEGIES.find((s) => s.id === id);
}
