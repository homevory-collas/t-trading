// Bot-trading: chạy chiến lược đang chọn ở tài khoản demo
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import { getStrategy } from "../services/strategies.js";

function BotTicket() {
  const { t } = useLanguage();
  const { strategyId, botRunning, setBotRunning, symbol } = useTrading();
  const { mode } = useAccount();
  const strategy = getStrategy(strategyId);

  return (
    <div className="ticket">
      <span className="ticket__label">{t("ticket.botTitle")}</span>
      <div className="bot-card">
        <div className="bot-card__row">
          <span className="caption">{t("hub.strategy")}</span>
          <strong>{strategy.name}</strong>
        </div>
        <div className="bot-card__row">
          <span className="caption">{t("table.instrument")}</span>
          <strong className="mono">{symbol}</strong>
        </div>
        <div className="bot-card__row">
          <span className="caption">{t("strategy.timeframe")}</span>
          <strong className="mono">{strategy.timeframe}</strong>
        </div>
      </div>
      <p className="caption">{t("ticket.botNote")}</p>
      {botRunning ? (
        <>
          <span className="badge badge--jade badge--dot">{t("ticket.botRunning")}</span>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => setBotRunning(false)}>
            {t("ticket.stopBot")}
          </button>
        </>
      ) : (
        <button type="button" className="btn btn--jade btn--block btn--lg" disabled={mode !== "demo"} onClick={() => setBotRunning(true)}>
          {t("ticket.runDemo")}
        </button>
      )}
    </div>
  );
}

export default BotTicket;
