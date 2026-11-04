// H6 — chân trang: cảnh báo rủi ro, giấy tờ pháp lý, social, các cột link, nội quy nền tảng
import { useLanguage, LANGUAGES } from "../hooks/useLanguage.jsx";
import Logo from "./Logo.jsx";
import Icon from "./Icon.jsx";
import "./Footer.css";

const DOC_ICONS = ["landmark", "shield", "file", "lock", "alert", "fingerprint"];

// Đổi href thành link thật của T-Trading
export const SOCIAL_LINKS = [
  { id: "facebook", name: "Facebook", mark: "f", href: "#facebook" },
  { id: "twitter", name: "Twitter", mark: "X", href: "#twitter" },
  { id: "linkedin", name: "LinkedIn", mark: "in", href: "#linkedin" },
  { id: "weibo", name: "微博 Weibo", mark: "微", href: "#weibo" },
];

function Footer() {
  const { t, lang, setLang } = useLanguage();
  const docs = t("footer.docs");
  const cols = t("footer.cols");

  return (
    <footer className="footer">
      <div className="container footer__top">
        <div className="risk-panel" role="note">
          <Icon name="alert" size={22} className="risk-panel__icon" />
          <div>
            <p className="risk-panel__title">{t("footer.riskTitle")}</p>
            <p className="risk-panel__body">{t("footer.riskBody")}</p>
          </div>
        </div>

        <div className="footer__legal">
          <div className="footer__legal-head">
            <span className="level-tag">H6</span>
            <h6 className="footer__legal-title">{t("footer.legalTitle")}</h6>
          </div>
          <ul className="footer__docs">
            {docs.map((doc, index) => (
              <li key={doc.title}>
                <a href="#legal" className="footer__doc">
                  <span className="footer__doc-icon">
                    <Icon name={DOC_ICONS[index]} size={20} />
                  </span>
                  <span className="footer__doc-text">
                    <span className="footer__doc-title">{doc.title}</span>
                    <span className="caption">{doc.meta}</span>
                  </span>
                  <Icon name="download" size={18} label={t("footer.download")} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="footer__main">
        <div className="footer__glow" aria-hidden="true" />
        <div className="container footer__grid">
          <div className="footer__brand">
            <Logo />
            <p className="footer__about">{t("footer.about")}</p>
            <div className="footer__social-head">
              <span className="level-tag">H6</span>
              <h6 className="visually-hidden">Social</h6>
            </div>
            <ul className="footer__social">
              {SOCIAL_LINKS.map((s) => (
                <li key={s.id}>
                  <a href={s.href} className="footer__social-link" aria-label={`T-Trading ${s.name}`}>
                    <span className="footer__social-mark">{s.mark}</span>
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
            <label className="footer__lang">
              <Icon name="globe" size={18} />
              <span className="visually-hidden">Language</span>
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {cols.map((col) => (
            <nav key={col.title} className="footer__col" aria-label={col.title}>
              <h6 className="footer__col-title">{col.title}</h6>
              <ul>
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#footer" className="footer__link">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="container footer__bottom">
          <span>{t("footer.copyright")}</span>
          <span>{t("footer.entity")}</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
