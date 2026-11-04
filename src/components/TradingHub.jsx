// H2 — khu giao dịch (mô hình 1: Terminal). Demo USD 5,000 ↔ tài khoản thật.
// Trái: danh sách mã · Giữa: chart + đường giao dịch · Phải: phiếu lệnh · Dưới: lệnh/vị thế/lịch sử
import { useEffect, useRef } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import usePrices from "../hooks/usePrices.js";
import { sma } from "../services/indicators.js";
import { money, signedMoney } from "../services/format.js";
import Watchlist from "./Watchlist.jsx";
import ChartPanel from "./ChartPanel.jsx";
import OrderPanel from "./OrderPanel.jsx";
import PositionsPanel from "./PositionsPanel.jsx";
import Icon from "./Icon.jsx";
import "./TradingHub.css";

const BOT_INTERVAL_MS = 15000;
const BOT_STAKE = 10;

function TradingHub({ headingLevel = 2 }) {
  const { t } = useLanguage();
  const { mode, setMode, summary, resetDemo, placeContract } = useAccount();
  const { symbol, botRunning, setBotRunning } = useTrading();
  const { prices, source, updatedAt } = usePrices();
  const Heading = `h${headingLevel}`;

  // Giữ giá mới nhất trong ref để bộ hẹn giờ của bot không bị tạo lại mỗi giây (sổ tay mục 8: useRef)
  const pricesRef = useRef(prices);
  const placeRef = useRef(placeContract);
  useEffect(() => {
    pricesRef.current = prices;
    placeRef.current = placeContract;
  });

  // Bot demo: mỗi 15 giây đặt lệnh 15s theo hướng giá so với MA 20
  useEffect(() => {
    if (!botRunning) return undefined;
    if (mode !== "demo") {
      setBotRunning(false);
      return undefined;
    }
    const id = setInterval(() => {
      const history = pricesRef.current[symbol]?.history ?? [];
      const ma = sma(history, 20);
      const last = history[history.length - 1];
      const direction = last >= ma[ma.length - 1] ? "up" : "down";
      placeRef.current({ symbol, direction, stake: BOT_STAKE, durationSec: 15 });
    }, BOT_INTERVAL_MS);
    return () => clearInterval(id);
  }, [botRunning, mode, symbol, setBotRunning]);

  const stats = [
    { label: t("hub.balance"), value: money(summary.balance) },
    { label: t("hub.equity"), value: money(summary.equity) },
    { label: t("hub.usedMargin"), value: money(summary.usedMargin) },
    { label: t("hub.freeMargin"), value: money(summary.freeMargin) },
    { label: t("hub.openPL"), value: signedMoney(summary.openPL), tone: summary.openPL > 0 ? "up" : summary.openPL < 0 ? "down" : "" },
  ];

  return (
    <section id="hub" className="hub" aria-labelledby="hub-title">
      <div className="hub__bar">
        <span className="level-tag">H2</span>
        <Heading id="hub-title" className="hub__title">
          {t("hub.title1")} <span className="hub__title-tone">{t("hub.title2")}</span>
        </Heading>

        <div className="segmented" role="group" aria-label="Account">
          <button type="button" className={`segmented__item ${mode === "demo" ? "is-active" : ""}`} onClick={() => setMode("demo")}>
            {t("hub.demo")} · USD 5,000
          </button>
          <button type="button" className={`segmented__item ${mode === "real" ? "is-active" : ""}`} onClick={() => setMode("real")}>
            {t("hub.real")}
          </button>
        </div>

        <dl className="hub__stats">
          {stats.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd className={`mono ${s.tone || ""}`}>{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="hub__bar-end">
          <span className={`badge badge--dot ${source === "api" ? "badge--up" : "badge--jade"}`}>
            {source === "api" ? t("hub.priceSourceApi") : t("hub.priceSource")}
          </span>
          {mode === "demo" && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetDemo}>
              <Icon name="refresh" size={16} />
              {t("hub.reset")}
            </button>
          )}
        </div>
      </div>

      <div className="hub__grid">
        <Watchlist prices={prices} />
        <div className="hub__center">
          <ChartPanel prices={prices} now={updatedAt} />
          <PositionsPanel now={updatedAt} />
        </div>
        <OrderPanel prices={prices} />
      </div>
    </section>
  );
}

export default TradingHub;
