// Form Đăng ký / Đăng nhập (controlled input — sổ tay React mục 6).
// Đăng ký hoặc đăng nhập xong → chuyển thẳng vào nền tảng giao dịch (/trade).
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import * as authApi from "../services/authApi.js";
import Icon from "./Icon.jsx";
import "./AuthForm.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s-]{8,16}$/;

const COUNTRIES = [
  { code: "SG", name: "Singapore" },
  { code: "JP", name: "Japan" },
  { code: "TH", name: "Thailand" },
  { code: "MY", name: "Malaysia" },
  { code: "ID", name: "Indonesia" },
  { code: "PH", name: "Philippines" },
];

function AuthForm({ initialMode = "register", showHeader = true }) {
  const { t } = useLanguage();
  const { login } = useAccount();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referral, setReferral] = useState("");
  const [country, setCountry] = useState("VN");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    const value = email.trim();
    if (!EMAIL_RE.test(value) && !PHONE_RE.test(value)) next.email = t("auth.errEmail");
    if (password.length < 8) next.password = t("auth.errPassword");
    if (mode === "register" && !country) next.country = "Select your country";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const request = mode === "register"
      ? authApi.register({ email: email.trim(), password, referral, country, phone: phone || null })
      : authApi.login({ email: email.trim(), password });
    request
      .then((data) => {
        login(data.user?.email ?? email.trim(), data.token);
        navigate("/trade");
      })
      .catch((err) => setErrors({ form: err.message }))
      .finally(() => setSubmitting(false));
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {showHeader && (
        <div className="auth-form__head">
          <span className="auth-form__title">{t("auth.start")}</span>
          <span className="badge badge--jade badge--dot">{t("auth.demoBadge")}</span>
        </div>
      )}

      <div className="segmented segmented--block" role="tablist" aria-label={t("auth.start")}>
        {["register", "login"].map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={`segmented__item ${mode === m ? "is-active" : ""}`}
            onClick={() => {
              setMode(m);
              setErrors({});
            }}
          >
            {t(`auth.${m}`)}
          </button>
        ))}
      </div>

      <div className={`field ${errors.email ? "field--error" : ""}`}>
        <label className="field__label" htmlFor={`auth-email-${mode}`}>
          {t("auth.email")}
        </label>
        <div className="field__control">
          <input
            id={`auth-email-${mode}`}
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder={t("auth.emailPh")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {errors.email && <span className="field__error">{errors.email}</span>}
      </div>

      <div className={`field ${errors.password ? "field--error" : ""}`}>
        <label className="field__label" htmlFor={`auth-password-${mode}`}>
          {t("auth.password")}
        </label>
        <div className="field__control">
          <input
            id={`auth-password-${mode}`}
            type="password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            placeholder={t("auth.passwordPh")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {errors.password && <span className="field__error">{errors.password}</span>}
      </div>

      {mode === "register" && (
        <>
          <div className={`field ${errors.country ? "field--error" : ""}`}>
            <label className="field__label" htmlFor="auth-country">
              Country
            </label>
            <div className="field__control">
              <select
                id="auth-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            {errors.country && <span className="field__error">{errors.country}</span>}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="auth-phone">
              {t("auth.phone")}
              <span className="field__aside">{t("auth.optional")}</span>
            </label>
            <div className="field__control">
              <input
                id="auth-phone"
                type="tel"
                placeholder="+84 90 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="auth-referral">
              {t("auth.referral")}
              <span className="field__aside">{t("auth.optional")}</span>
            </label>
            <div className="field__control">
              <input
                id="auth-referral"
                type="text"
                placeholder={t("auth.referralPh")}
                value={referral}
                onChange={(e) => setReferral(e.target.value)}
              />
            </div>
          </div>
        </>
      )}

      {errors.form && <p className="field__error">{errors.form}</p>}

      <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
        {mode === "register" ? t("auth.create") : t("auth.signIn")}
        <Icon name="arrow-right" size={18} />
      </button>

      <p className="caption">{t("auth.after")}</p>
    </form>
  );
}

export default AuthForm;
