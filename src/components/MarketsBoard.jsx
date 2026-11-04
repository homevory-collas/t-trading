// Trong H2: bảng sản phẩm 7 tab — MT5, Forex 15s–60m, Bot, Crypto/Cổ phiếu/Năng lượng/Vật chất top 10
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import usePrices from "../hooks/usePrices.js";
import { getInstrument, listByCategory, MT5_SYMBOLS, formatPrice } from "../services/priceApi.js";
import { EXPIRIES } from "../services/format.js";
import Delta from "./Delta.jsx";
import Icon from "./Icon.jsx";
import "./MarketsBoard.css";

const TABS = [
  { id: "mt5", icon: "candles" },
  { id: "forex", icon: "timer" },
  { id: "bot", icon: "activity" },
  { id: "crypto", icon: "coins" },
  { id: "stocks", icon: "chart-line" },
  { id: "energy", icon: "trending" },
  { id: "commodities", icon: "scale" },
];

const BOTS = [
  { id: "trend", name: "Trend bot", strategy: "Trend following · MMA 20/50/200", markets: "Forex, Gold" },
  { id: "grid", name: "Grid bot", strategy: "Grid · Bollinger", markets: "Forex, Crypto" },
  { id: "brk", name: "Breakout bot", strategy: "Breakout · Bollinger + Volume", markets: "Indices, Crypto" },
  { id: "scalp", name: "Scalping bot", strategy: "Scalping · EMA 9/21", markets: "Forex" },
  { id: "hedge", name: "Hedging bot", strategy: "Hedging · MA 50", markets: "Forex" },
  { id: "algo", name: "Custom bot", strategy: "Algorithmic · your rules", markets: "Any" },
];

function MarketsBoard() {
  const { t } = useLanguage();
  const { setSymbol, setProduct, applyStrategy } = useTrading();
  const { prices } = usePrices();
  const navigate = useNavigate();
  const [tab, setTab] = useState("crypto");

  const symbols =
    tab === "mt5" ? MT5_SYMBOLS : tab === "forex" ? listByCategory("forex").map((i) => i.symbol) : tab === "bot" ? [] : listByCategory(tab).map((i) => i.symbol);

  function goTrade(symbol) {
    setSymbol(symbol);
    setProduct(tab === "mt5" ? "mt5" : "ft");
    navigate("/#hub");
  }

  function runBot(strategyId) {
    applyStrategy(strategyId);
    setProduct("bot");
    navigate("/#hub");
  }

  return (
    <div id="markets" className="markets card">
      <div className="markets__head">
        <h3 className="markets__title">
          {t("markets.title")} <span className="muted">{t("markets.tone")}</span>
        </h3>
        <span className="caption">{t("common.sample")}</span>
      </div>

      <div className="chips" role="tablist" aria-label={t("markets.eyebrow")}>
        {TABS.map((tb) => (
          <button key={tb.id} type="button" role="tab" aria-selected={tab === tb.id} className={`chip markets__tab ${tab === tb.id ? "is-active" : ""}`} onClick={() => setTab(tb.id)}>
            <Icon name={tb.icon} size={16} />
            {t(`markets.tabs.${tb.id}`)}
          </button>
        ))}
      </div>

      <div className="markets__desc">
        <p className="muted">{t(`markets.desc.${tab}`)}</p>
        {tab === "forex" && (
          <div className="chips">
            {EXPIRIES.map((e) => (
              <span key={e.sec} className="chip chip--mono markets__expiry">
                {e.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="table-wrap">
        {tab === "bot" ? (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("markets.botCols.name")}</th>
                <th>{t("markets.botCols.strategy")}</th>
                <th>{t("markets.botCols.markets")}</th>
                <th>{t("markets.botCols.status")}</th>
                <th className="num" />
              </tr>
            </thead>
            <tbody>
              {BOTS.map((b, i) => (
                <tr key={b.id}>
                  <td className="mono muted">{i + 1}</td>
                  <td>{b.name}</td>
                  <td className="muted">{b.strategy}</td>
                  <td>{b.markets}</td>
                  <td>
                    <span className="badge badge--jade">{t("markets.botReady")}</span>
                  </td>
                  <td className="num">
                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => runBot(b.id)}>
                      {t("markets.runDemo")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("table.instrument")}</th>
                <th>{t("table.name")}</th>
                <th className="num">{t("table.price")}</th>
                <th className="num">{t("table.change")}</th>
                <th className="num" />
              </tr>
            </thead>
            <tbody>
              {symbols.map((symbol, i) => {
                const inst = getInstrument(symbol);
                const p = prices[symbol];
                return (
                  <tr key={symbol}>
                    <td className="mono muted">{i + 1}</td>
                    <td>{symbol}</td>
                    <td className="muted">{inst.name}</td>
                    <td className="num">{formatPrice(symbol, p.price)}</td>
                    <td className="num">
                      <Delta value={p.change} />
                    </td>
                    <td className="num">
                      <button type="button" className="btn btn--secondary btn--sm" onClick={() => goTrade(symbol)}>
                        {tab === "forex" ? `${t("ticket.up")} / ${t("ticket.down")}` : t("markets.trade")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default MarketsBoard;
