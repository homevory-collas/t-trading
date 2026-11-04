import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import AuthForm from "../components/AuthForm.jsx";
import "./Home.css";

function Register() {
  const { t } = useLanguage();
  return (
    <div className="auth-page">
      <div className="card auth-page__card">
        <h1 className="auth-page__title">{t("auth.registerTitle")}</h1>
        <AuthForm key="register" initialMode="register" showHeader={false} />
        <p className="auth-page__switch">
          {t("auth.haveAccount")} <Link to="/login">{t("nav.login")}</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
