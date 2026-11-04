// Trong H2: 15 chiến lược + bật/tắt đường chart (MMA, EMA, BB, RSI, MACD, Volume) + công cụ R:R
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { STRATEGIES, STRATEGY_GROUPS, CHART_LINES, getStrategy } from "../services/strategies.js";
import RRCalculator from "./RRCalculator.jsx";
import Icon from "./Icon.jsx";
import "./StrategyPanel.css";

const RISK_BADGE = { std: "", hi: "badge--warn", max: "badge--down" };

function StrategyPanel() {
  const { t } = useLanguage();
  const { strategyId, applyStrategy, lines, toggleLine, setProduct, setBotRunning } = useTrading();
  const navigate = useNavigate();
  const current = getStrategy(strategyId);
  const lineNames = current.lines.map((id) => CHART_LINES.find((l) => l.id === id)?.name).join(" · ") || "—";

  function goChart() {
    navigate("/#hub");
  }

  function runBot() {
    setProduct("bot");
    setBotRunning(true);
    navigate("/#hub");
  }

  return (
    <div className="strategy card">
      <div className="strategy__col strategy__col--main">
        <div className="strategy__head">
          <h3 className="strategy__title">{t("strategy.title")}</h3>
          <span className="caption">{t("strategy.hint")}</span>
        </div>

        {STRATEGY_GROUPS.map((group) => (
          <div key={group} className="strategy__group">
            <span className="strategy__group-label">{t(`strategy.groups.${group}`)}</span>
            <div className="chips">
              {STRATEGIES.filter((s) => s.group === group).map((s) => (
                <button key={s.id} type="button" aria-pressed={strategyId === s.id} className={`chip strategy__chip ${strategyId === s.id ? "is-active" : ""}`} onClick={() => applyStrategy(s.id)}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="strategy__detail">
          <div className="strategy__detail-head">
            <h4 className="strategy__detail-name">{current.name}</h4>
            <span className={`badge ${RISK_BADGE[current.risk]}`}>{t(`strategy.risk.${current.risk}`)}</span>
            <span className="caption">
              {t("strategy.timeframe")} {current.timeframe}
            </span>
          </div>
          <p className="muted strategy__desc">{t(`strategy.desc.${current.id}`)}</p>
          <p className="caption">
            {t("strategy.chartLines")}: {lineNames}
          </p>
          <div className="strategy__actions">
            <button type="button" className="btn btn--secondary btn--sm" onClick={goChart}>
              <Icon name="chart-line" size={16} />
              {t("strategy.apply")}
            </button>
            <button type="button" className="btn btn--jade btn--sm" onClick={runBot}>
              <Icon name="activity" size={16} />
              {t("strategy.runBot")}
            </button>
          </div>
        </div>
      </div>

      <div className="strategy__col">
        <h4 className="strategy__title">{t("strategy.lines")}</h4>
        <p className="caption">{t("strategy.linesHint")}</p>
        <ul className="strategy__lines">
          {CHART_LINES.map((l) => {
            const on = lines.includes(l.id);
            return (
              <li key={l.id} className="strategy__line">
                <span className="strategy__swatch" style={{ backgroundColor: l.color }} aria-hidden="true" />
                <span className="strategy__line-text">
                  <span className="strategy__line-name">{l.name}</span>
                  <span className="caption">{l.sub}</span>
                </span>
                <button type="button" aria-pressed={on} aria-label={l.name} className={`toggle ${on ? "is-on" : ""}`} onClick={() => toggleLine(l.id)}>
                  {on ? t("strategy.on") : t("strategy.off")}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="strategy__col">
        <RRCalculator />
      </div>
    </div>
  );
}

export default StrategyPanel;
