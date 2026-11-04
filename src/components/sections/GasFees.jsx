// H3 — Phí gas của sàn + FAQ
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import FAQ from "../FAQ.jsx";

const NETWORKS = ["USDT · TRC20", "USDT · ERC20", "USDT · BEP20"];

function GasFees() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.gas.${k}`);
  const cols = s("cols");
  const tbc = t("common.tbc");

  return (
    <section id="gas-fees" className="section">
      <SectionHeading level={3} tags={["H3 · Phí gas của sàn", "H4 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="split">
        <div className="compare">
          <div className="compare__row compare__row--head">
            {cols.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <div className="compare__body">
            {NETWORKS.map((n) => (
              <div key={n} className="compare__row">
                <span>{n}</span>
                <span className="badge badge--warn">{tbc}</span>
                <span className="badge badge--warn">{tbc}</span>
                <span className="badge badge--warn">{tbc}</span>
              </div>
            ))}
          </div>
          <div className="compare__row compare__row--highlight">
            {s("hidden").map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <p className="caption">{s("note")}</p>
        </div>
        <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={4} idPrefix="gas" />
      </div>
    </section>
  );
}

export default GasFees;
