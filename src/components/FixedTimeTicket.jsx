// Phiếu lệnh Fixed-Time: chọn thời hạn 15s → 60m, số tiền, rồi Up / Down
import { useState, useMemo } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount, DEMO_PAYOUT_RATE } from "../hooks/useAccount.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { EXPIRIES, money } from "../services/format.js";
import Icon from "./Icon.jsx";

const STEP = 10;

function FixedTimeTicket() {
  const { t } = useLanguage();
  const { placeContract, canTrade } = useAccount();
  const { symbol } = useTrading();
  const [expiry, setExpiry] = useState(60);
  const [stake, setStake] = useState(100);
  const [message, setMessage] = useState(null);
  
  // Tính profit dynamically để luôn đúng với stake hiện tại
  const profit = useMemo(() => stake * DEMO_PAYOUT_RATE, [stake]);

  function place(direction) {
    const result = placeContract({ symbol, direction, stake: Number(stake), durationSec: expiry });
    setMessage(result.ok ? { type: "ok", text: t("ticket.placed") } : { type: "error", text: t("ticket.insufficient") });
  }

  return (
    <div className="ticket">
      <div className="ticket__group">
        <span className="ticket__label">{t("ticket.expiry")}</span>
        <div className="expiry-grid">
          {EXPIRIES.map((e) => (
            <button key={e.sec} type="button" className={`chip chip--mono ${expiry === e.sec ? "is-active" : ""}`} onClick={() => setExpiry(e.sec)}>
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ticket__group">
        <label className="ticket__label" htmlFor="ft-stake">
          {t("ticket.stake")}
        </label>
        <div className="stepper">
          <button type="button" className="stepper__btn" aria-label="−" onClick={() => setStake((s) => Math.max(STEP, s - STEP))}>
            <Icon name="minus" size={16} />
          </button>
          <div className="field__control field__control--mono stepper__input">
            <span className="field__prefix">USD</span>
            <input id="ft-stake" type="number" min="1" step="1" value={stake} onChange={(e) => setStake(Math.max(0, Number(e.target.value)))} />
          </div>
          <button type="button" className="stepper__btn" aria-label="+" onClick={() => setStake((s) => s + STEP)}>
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      <dl className="ticket__figures">
        <div>
          <dt>{t("ticket.ifWin")}</dt>
          <dd className="mono up">{money(profit)}</dd>
        </div>
        <div>
          <dt>{t("ticket.totalBack")}</dt>
          <dd className="mono">{money(stake + profit)}</dd>
        </div>
        <div>
          <dt>{t("ticket.canLose")}</dt>
          <dd className="mono down">{money(stake)}</dd>
        </div>
      </dl>
      <p className="caption">{t("ticket.payoutDemo")}</p>

      <div className="ticket__actions">
        <button type="button" className="btn btn--up btn--lg" disabled={!canTrade} onClick={() => place("up")}>
          <Icon name="arrow-up" size={18} />
          {t("ticket.up")}
        </button>
        <button type="button" className="btn btn--down btn--lg" disabled={!canTrade} onClick={() => place("down")}>
          <Icon name="arrow-down" size={18} />
          {t("ticket.down")}
        </button>
      </div>

      {message && <p className={`ticket__message ticket__message--${message.type}`}>{message.text}</p>}
      <p className="caption">{t("ticket.riskLine")}</p>
    </div>
  );
}

export default FixedTimeTicket;
