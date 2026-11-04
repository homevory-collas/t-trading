// H1 — phần mở đầu: thông điệp chính + nút + form đăng ký (kiểu Main 2: chia đôi)
import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import AuthForm from "./AuthForm.jsx";
import HeroArt from "./HeroArt.jsx";
import Icon from "./Icon.jsx";
import "./Hero.css";

function Hero() {
  const { t } = useLanguage();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroArt />
      <div className="hero__inner container container--wide">
        <div className="hero__copy">
          <span className="level-tag">H1</span>
          <span className="eyebrow">{t("hero.eyebrow")}</span>
          <h1 id="hero-title" className="hero__title">
            {t("hero.title1")}
            <br />
            <span className="hero__title-tone">{t("hero.title2")}</span>
          </h1>
          <p className="hero__lede">{t("hero.lede")}</p>
          <div className="hero__actions">
            <Link to="/#hub" className="btn btn--jade btn--lg">
              <Icon name="candles" size={18} />
              {t("hero.ctaDemo")}
            </Link>
            <Link to="/#trading-rules" className="btn btn--ghost btn--lg">
              <Icon name="book" size={18} />
              {t("hero.ctaRules")}
            </Link>
          </div>
          <p className="caption">{t("hero.risk")}</p>
        </div>

        <div className="hero__form card">
          <AuthForm />
        </div>
      </div>
    </section>
  );
}

export default Hero;
