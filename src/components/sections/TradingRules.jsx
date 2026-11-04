// H3 — Luật giao dịch (Forex, MT5) + FAQ
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import FAQ from "../FAQ.jsx";

function RuleCard({ title, items, values, readFull, tbc }) {
  return (
    <div className="card info-card">
      <h4 className="info-card__title info-card__title--lg">{title}</h4>
      <ul className="rule-list">
        {items.map((item, i) => (
          <li key={item}>
            <span>{item}</span>
            {values[i] ? <span className="rule-list__value">{values[i]}</span> : <span className="badge badge--warn">{tbc}</span>}
          </li>
        ))}
      </ul>
      <a href="#trading-rules" className="info-card__link">
        {readFull}
      </a>
    </div>
  );
}

function TradingRules() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.rules.${k}`);

  return (
    <section id="trading-rules" className="section">
      <SectionHeading level={3} tags={["H3 · Luật giao dịch", "H4 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="split">
        <div className="grid-2">
          <RuleCard title={s("forex")} items={s("forexItems")} values={["15s – 60m"]} readFull={s("readFull")} tbc={t("common.tbc")} />
          <RuleCard title={s("mt5")} items={s("mt5Items")} values={[s("orderTypes")]} readFull={s("readFull")} tbc={t("common.tbc")} />
        </div>
        <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={4} defaultOpen={0} idPrefix="rules" />
      </div>
    </section>
  );
}

export default TradingRules;
