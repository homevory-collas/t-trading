// Phiếu lệnh MT5 Margin / Futures: Buy/Sell, khối lượng, Stop Loss, Take Profit
import { useState, useMemo } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount, marginFor } from "../hooks/useAccount.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { money } from "../services/format.js";
import Icon from "./Icon.jsx";

function MarginTicket({ prices, futures = false }) {
  const { t } = useLanguage();
  const { openPosition, canTrade } = useAccount();
  const { symbol } = useTrading();
  const [side, setSide] = useState("buy");
  const [volume, setVolume] = useState(0.1);
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [message, setMessage] = useState(null);

  const price = prices[symbol]?.price ?? 0;
  // Tính margin động khi volume hoặc price thay đổi
  const required = useMemo(
    () => marginFor(symbol, Number(volume), price),
    [symbol, volume, price]
  );

  function place() {
    const result = openPosition({ symbol, side, volume: Number(volume), sl: Number(sl) || null, tp: Number(tp) || null });
    setMessage(result.ok ? { type: "ok", text: t("ticket.placed") } : { type: "error", text: t("ticket.insufficient") });
  }

  const step = 0.01;

  return (
    <div className="ticket">
      {futures && <p className="caption">{t("ticket.futuresNote")}</p>}

      <div className="segmented segmented--block trade-side" role="group">
        <button type="button" aria-pressed={side === "buy"} className={`segmented__item ${side === "buy" ? "is-active is-buy" : ""}`} onClick={() => setSide("buy")}>
          {t("ticket.buy")}
        </button>
        <button type="button" aria-pressed={side === "sell"} className={`segmented__item ${side === "sell" ? "is-active is-sell" : ""}`} onClick={() => setSide("sell")}>
          {t("ticket.sell")}
        </button>
      </div>

      <div className="ticket__group">
        <label className="ticket__label" htmlFor="mt-volume">
          {t("ticket.volume")}
        </label>
        <div className="stepper">
          <button type="button" className="stepper__btn" aria-label="−" onClick={() => setVolume((v) => Math.max(step, +(v - step).toFixed(2)))}>
            <Icon name="minus" size={16} />
          </button>
          <div className="field__control field__control--mono stepper__input">
            <input id="mt-volume" type="number" min={step} step={step} value={volume} onChange={(e) => setVolume(Math.max(0, Number(e.target.value)))} />
          </div>
          <button type="button" className="stepper__btn" aria-label="+" onClick={() => setVolume((v) => +(v + step).toFixed(2))}>
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      <div className="ticket__row">
        <div className="field">
          <label className="field__label" htmlFor="mt-sl">
            {t("ticket.sl")} <span className="field__aside">{t("ticket.optional")}</span>
          </label>
          <div className="field__control field__control--mono">
            <input id="mt-sl" type="number" step="any" value={sl} onChange={(e) => setSl(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="mt-tp">
            {t("ticket.tp")} <span className="field__aside">{t("ticket.optional")}</span>
          </label>
          <div className="field__control field__control--mono">
            <input id="mt-tp" type="number" step="any" value={tp} onChange={(e) => setTp(e.target.value)} />
          </div>
        </div>
      </div>

      <dl className="ticket__figures">
        <div>
          <dt>{t("ticket.requiredMargin")}</dt>
          <dd className="mono">{money(required)}</dd>
        </div>
        <div>
          <dt>{t("ticket.leverage")}</dt>
          <dd className="mono">1:100</dd>
        </div>
      </dl>
      <p className="caption">{t("ticket.leverageDemo")}</p>

      <button type="button" className={`btn btn--lg btn--block ${side === "buy" ? "btn--up" : "btn--down"}`} disabled={!canTrade} onClick={place}>
        {side === "buy" ? t("ticket.placeBuy") : t("ticket.placeSell")}
      </button>

      {message && <p className={`ticket__message ticket__message--${message.type}`}>{message.text}</p>}
      <p className="caption">{t("ticket.riskLineMargin")}</p>
    </div>
  );
}

export default MarginTicket;
