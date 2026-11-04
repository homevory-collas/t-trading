// Lựa chọn trong khu giao dịch dùng chung giữa các component:
// mã đang xem, sản phẩm, đường chart đang bật, chiến lược đang chọn, bot demo.
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { getStrategy } from "../services/strategies.js";

const TradingContext = createContext(null);

export function TradingProvider({ children }) {
  const [symbol, setSymbol] = useState("EUR/USD");
  const [product, setProduct] = useState("ft"); // ft | mt5 | fut | bot
  const [strategyId, setStrategyId] = useState("trend");
  const [lines, setLines] = useState(getStrategy("trend").lines);
  const [botRunning, setBotRunning] = useState(false);

  const toggleLine = useCallback((id) => {
    setLines((prev) => (prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]));
  }, []);

  // Chọn chiến lược → tự bật các đường chart phù hợp
  const applyStrategy = useCallback((id) => {
    const s = getStrategy(id);
    if (!s) return;
    setStrategyId(id);
    setLines(s.lines);
  }, []);

  const value = useMemo(
    () => ({ symbol, setSymbol, product, setProduct, strategyId, applyStrategy, lines, toggleLine, botRunning, setBotRunning }),
    [symbol, product, strategyId, applyStrategy, lines, toggleLine, botRunning]
  );

  return <TradingContext.Provider value={value}>{children}</TradingContext.Provider>;
}

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error("useTrading must be used inside TradingProvider");
  return ctx;
}
