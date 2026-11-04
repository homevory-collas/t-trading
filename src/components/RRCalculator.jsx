// Công cụ R:R (Risk : Reward): nhập Entry, Stop Loss, Take Profit, % rủi ro → tỷ lệ, số pip, số tiền
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import usePrices from "../hooks/usePrices.js";
import { getInstrument } from "../services/priceApi.js";
import { money } from "../services/format.js";

function round(value, digits) {
  return Number(value.toFixed(digits));
}

function RRCalculator() {
  const { t } = useLanguage();
  const { summary } = useAccount();
  const { symbol } = useTrading();
  const { prices } = usePrices();
  const inst = getInstrument(symbol);

  const [entry, setEntry] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [riskPct, setRiskPct] = useState(1);

  // Đổi mã → điền giá hiện tại, SL cách 10 pip, TP theo tỷ lệ 1:2
  function fillFromPrice(ratio = 2) {
    const price = prices[symbol]?.price;
    if (price == null) return;
    const dist = inst.pip * 10;
    setEntry(String(round(price, inst.digits)));
    setSl(String(round(price - dist, inst.digits)));
    setTp(String(round(price + dist * ratio, inst.digits)));
  }

  useEffect(() => {
    fillFromPrice(2);
    // Chỉ chạy lại khi đổi mã
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol]);

  function applyRatio(ratio) {
    const e = Number(entry);
    const s = Number(sl);
    if (!e || !s) return fillFromPrice(ratio);
    const dist = Math.abs(e - s);
    const target = s < e ? e + dist * ratio : e - dist * ratio;
    setTp(String(round(target, inst.digits)));
  }

  const result = useMemo(() => {
    const e = Number(entry);
    const s = Number(sl);
    const p = Number(tp);
    const valid = e > 0 && s > 0 && p > 0 && ((s < e && p > e) || (s > e && p < e));
    if (!valid) return { valid: false };
    const risk = Math.abs(e - s);
    const reward = Math.abs(p - e);
    const ratio = reward / risk;
    const riskAmount = (summary.balance * Number(riskPct)) / 100;
    return {
      valid: true,
      ratio,
      riskPips: risk / inst.pip,
      rewardPips: reward / inst.pip,
      riskAmount,
      rewardAmount: riskAmount * ratio,
      side: p > e ? "buy" : "sell",
    };
  }, [entry, sl, tp, riskPct, summary.balance, inst]);

  const currentRatio = result.valid ? Math.round(result.ratio) : null;

  return (
    <div className="rr">
      <div className="rr__head">
        <h4 className="rr__title">{t("rr.title")}</h4>
        <div className="chips">
          {[1, 2, 3].map((r) => (
            <button key={r} type="button" className={`chip chip--mono ${currentRatio === r ? "is-active" : ""}`} onClick={() => applyRatio(r)}>
              1:{r}
            </button>
          ))}
        </div>
      </div>

      <div className="rr__inputs">
        {[
          { id: "rr-entry", label: t("rr.entry"), value: entry, set: setEntry },
          { id: "rr-sl", label: t("rr.sl"), value: sl, set: setSl },
          { id: "rr-tp", label: t("rr.tp"), value: tp, set: setTp },
        ].map((f) => (
          <div key={f.id} className="field">
            <label className="field__label" htmlFor={f.id}>
              {f.label}
            </label>
            <div className="field__control field__control--mono">
              <input id={f.id} type="number" step="any" value={f.value} onChange={(e) => f.set(e.target.value)} />
            </div>
          </div>
        ))}
      </div>

      <div className="rr__row">
        <div className="field rr__risk">
          <label className="field__label" htmlFor="rr-pct">
            {t("rr.riskPct")}
          </label>
          <div className="field__control field__control--mono">
            <input id="rr-pct" type="number" min="0.1" max="100" step="0.1" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => fillFromPrice(currentRatio || 2)}>
          {t("rr.useCurrent")}
        </button>
      </div>

      {result.valid ? (
        <>
          <div className="rr__bar" aria-hidden="true">
            <span className="rr__bar-risk" style={{ flexGrow: 1 }} />
            <span className="rr__bar-reward" style={{ flexGrow: result.ratio }} />
          </div>
          <div className="rr__legend">
            <span>▼ {t("rr.risk")} {result.riskPips.toFixed(1)} pips</span>
            <span>{t("rr.rewardLbl")} {result.rewardPips.toFixed(1)} pips ▲</span>
          </div>
          <div className="rr__ratio">
            <span>{t("rr.ratio")}</span>
            <span className="mono">1 : {result.ratio.toFixed(1)}</span>
          </div>
          <dl className="rr__amounts">
            <div>
              <dt>{t("rr.riskAmount")}</dt>
              <dd className="mono">{money(result.riskAmount)}</dd>
            </div>
            <div>
              <dt>{t("rr.reward")}</dt>
              <dd className="mono">{money(result.rewardAmount)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="field__error">{t("rr.invalid")}</p>
      )}
      <p className="caption">{t("rr.note")}</p>
    </div>
  );
}

export default RRCalculator;
