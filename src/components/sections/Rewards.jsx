// H4 — Thưởng + FAQ (H5)
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import FAQ from "../FAQ.jsx";
import Icon from "../Icon.jsx";

const ICONS = ["gift", "download", "trending", "star"];

function Rewards() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.rewards.${k}`);

  return (
    <section id="rewards" className="section">
      <SectionHeading level={4} tags={["H4 · Thưởng", "H5 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="split">
        <div className="grid-2">
          {s("items").map((r, i) => (
            <div key={r.title} className="card info-card">
              <div className="info-card__top">
                <span className="info-card__icon">
                  <Icon name={ICONS[i]} size={22} />
                </span>
                <span className="badge badge--warn">{t("common.tbc")}</span>
              </div>
              <h5 className="info-card__title info-card__title--lg">{r.title}</h5>
              <p className="info-card__body">{r.body}</p>
              <a href="#rewards" className="info-card__link">
                {s("terms")}
              </a>
            </div>
          ))}
        </div>
        <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={5} idPrefix="rewards" />
      </div>
    </section>
  );
}

export default Rewards;
