// H3 — Giới thiệu công ty
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";

function About() {
  const { t } = useLanguage();
  const cards = t("sections.about.cards");
  const stats = t("sections.about.stats");

  return (
    <section id="about" className="section">
      <SectionHeading level={3} tags={["H3 · Giới thiệu công ty"]} eyebrow={t("sections.about.eyebrow")} title={t("sections.about.title1")} tone={t("sections.about.title2")} />
      <div className="split">
        <div className="grid-3">
          {cards.map((c) => (
            <div key={c.title} className="card info-card">
              <h4 className="info-card__title">{c.title}</h4>
              <p className="info-card__body">{c.body}</p>
            </div>
          ))}
        </div>
        <div className="stat-strip">
          {stats.map((s) => (
            <div key={s.label} className="stat-strip__item">
              <span className="stat-strip__value">{s.value}</span>
              <span className="stat-strip__label">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default About;
