// H3 — Copy-trading + FAQ
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import Steps from "../Steps.jsx";
import FAQ from "../FAQ.jsx";

// Dữ liệu mẫu — sau này lấy từ API
const TRADERS = [
  { id: "a", name: "[Trader A]", style: "Swing" },
  { id: "b", name: "[Trader B]", style: "Trend following" },
  { id: "c", name: "[Trader C]", style: "Grid bot" },
];

function CopyTrading() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.copy.${k}`);

  return (
    <section id="copy-trading" className="section">
      <SectionHeading level={3} tags={["H3 · Copy-trading", "H4 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="split">
        <div className="section__stack">
          <div className="card card--padded">
            <Steps items={s("steps")} direction="horizontal" />
          </div>
          <div className="grid-3">
            {TRADERS.map((tr) => (
              <div key={tr.id} className="card info-card">
                <span className="info-card__title">{tr.name}</span>
                <span className="badge badge--jade">{tr.style}</span>
                <div className="mini-stat">
                  <span>{s("return30")}</span>
                  <span className="mono">[+00.0%]</span>
                </div>
                <div className="mini-stat">
                  <span>{s("copiers")}</span>
                  <span className="mono">[000]</span>
                </div>
                <button type="button" className="btn btn--secondary btn--sm btn--block">
                  {s("copyBtn")}
                </button>
              </div>
            ))}
          </div>
        </div>
        <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={4} idPrefix="copy" />
      </div>
    </section>
  );
}

export default CopyTrading;
