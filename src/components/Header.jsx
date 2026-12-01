// Thanh đầu trang: logo, menu, đổi ngôn ngữ, Log in / Sign up
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useLanguage, LANGUAGES } from "../hooks/useLanguage.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import Logo from "./Logo.jsx";
import Icon from "./Icon.jsx";
import "./Header.css";

const NAV_ITEMS = [
  { key: "trade", to: "/trade" },
  { key: "markets", to: "/#markets" },
  { key: "copy", to: "/#copy-trading" },
  { key: "ranking", to: "/#ranking" },
  { key: "rewards", to: "/#rewards" },
  { key: "livestream", to: "/#livestream" },
  { key: "blog", to: "/#market-info" },
];

function Header() {
  const { t, lang, setLang } = useLanguage();
  const { user, logout } = useAccount();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="header">
      <div className="header__inner container container--wide">
        <Link to="/" className="header__brand" aria-label={t("nav.home")} onClick={closeMenu}>
          <Logo />
        </Link>

        <nav className={`header__nav ${menuOpen ? "is-open" : ""}`} aria-label="Main">
          <ul className="header__links">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                {item.to.includes("#") ? (
                  <Link to={item.to} className="header__link" onClick={closeMenu}>
                    {t(`nav.${item.key}`)}
                  </Link>
                ) : (
                  <NavLink to={item.to} className="header__link" onClick={closeMenu} end>
                    {t(`nav.${item.key}`)}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="header__actions">
          <label className="header__lang">
            <Icon name="globe" size={18} />
            <span className="visually-hidden">{t("nav.language")}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          {user ? (
            <>
              <NavLink to="/wallet" className="header__link header__wallet" title={t("wallet.title")}>
                <Icon name="wallet" size={18} />
                <span>{t("wallet.title")}</span>
              </NavLink>
              {user.role === "admin" && (
                <Link to="/admin" className="btn btn--jade btn--sm header__admin">
                  📊 {t("admin.admin_panel")}
                </Link>
              )}
              <span className="header__user" title={user.email}>
                <Icon name="user" size={18} />
                <span className="header__user-email">{user.email}</span>
              </span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={logout}>
                {t("auth.logout")}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--secondary btn--sm header__login">
                <Icon name="user" size={16} />
                {t("nav.login")}
              </Link>
              <Link to="/register" className="btn btn--jade btn--sm">
                {t("nav.signup")}
              </Link>
            </>
          )}

          <button
            type="button"
            className="header__menu-btn"
            aria-label={t("nav.menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? "x" : "menu"} size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
