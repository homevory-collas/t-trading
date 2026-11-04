// H3 — Hướng dẫn đăng kí + Hướng dẫn nạp & rút tiền (gộp 1) + FAQ
import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import Steps from "../Steps.jsx";
import FAQ from "../FAQ.jsx";
import Icon from "../Icon.jsx";

const GUIDE_ICONS = ["user", "download", "upload"];
const GUIDE_LINKS = ["/register", "/#guides", "/#guides"];

function Guides() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.guides.${k}`);
  const items = s("items");

  return (
    <section id="guides" className="section">
      <SectionHeading level={3} tags={["H3 · Hướng dẫn đăng kí + nạp & rút tiền", "H4 × 3", "H4 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="grid-3">
        {items.map((g, i) => (
          <div key={g.title} className="card info-card">
            <div className="info-card__head-row">
              <span className="info-card__icon">
                <Icon name={GUIDE_ICONS[i]} size={22} />
              </span>
              <h4 className="info-card__title info-card__title--lg">{g.title}</h4>
            </div>
            <Steps items={g.steps} />
            <Link to={GUIDE_LINKS[i]} className="btn btn--secondary btn--sm info-card__link">
              {g.cta}
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        ))}
      </div>
      <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={4} idPrefix="guides" />
    </section>
  );
}

export default Guides;
