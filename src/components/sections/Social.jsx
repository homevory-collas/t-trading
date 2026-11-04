// H4 — Social: Facebook, Twitter, LinkedIn, 微博
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import { SOCIAL_LINKS } from "../../services/socialLinks.js";
import Icon from "../Icon.jsx";

function Social() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.social.${k}`);

  return (
    <section id="social" className="section">
      <SectionHeading level={4} tags={["H4 · Social"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="grid-4">
        {SOCIAL_LINKS.map((link) => (
          <div key={link.id} className="card info-card">
            <span className="social-mark" aria-hidden="true">
              {link.mark}
            </span>
            <span className="info-card__title">{link.name}</span>
            <span className="caption mono">@[ttrading]</span>
            <p className="info-card__body">{s(`items.${link.id}`)}</p>
            <a href={link.href} className="btn btn--secondary btn--sm info-card__link">
              <Icon name="external" size={16} />
              {s("follow")}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Social;
