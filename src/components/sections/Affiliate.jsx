// H4 — Affiliate + FAQ (H5). Mức hoa hồng để TBC (anh tính sau).
import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import FAQ from "../FAQ.jsx";
import Icon from "../Icon.jsx";

function Affiliate() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.affiliate.${k}`);

  return (
    <section id="affiliate" className="section">
      <SectionHeading level={4} tags={["H4 · Affiliate", "H5 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="split">
        <div className="grid-2">
          <div className="highlight-panel">
            <span className="eyebrow">{s("chip")}</span>
            {s("tiers").map((tier) => (
              <div key={tier.label} className="highlight-panel__row">
                <span className="highlight-panel__label">
                  <h5 className="info-card__title">{tier.label}</h5>
                  <span className="caption">{tier.sub}</span>
                </span>
                <span className="highlight-panel__value">{t("common.tbc")}</span>
              </div>
            ))}
            <p className="caption">{s("footnote")}</p>
          </div>
          <div className="card info-card">
            <h5 className="info-card__title">{s("howTitle")}</h5>
            <ul className="check-list">
              {s("how").map((line) => (
                <li key={line}>
                  <Icon name="check" size={18} />
                  {line}
                </li>
              ))}
            </ul>
            <Link to="/register" className="btn btn--jade info-card__link">
              {s("cta")}
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
        <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={5} idPrefix="aff" />
      </div>
    </section>
  );
}

export default Affiliate;
