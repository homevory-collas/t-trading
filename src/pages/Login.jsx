import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import AuthForm from "../components/AuthForm.jsx";
import "./Home.css";

function Login() {
  const { t } = useLanguage();
  return (
    <div className="auth-page">
      <div className="card auth-page__card">
        <h1 className="auth-page__title">{t("auth.loginTitle")}</h1>
        <AuthForm key="login" initialMode="login" showHeader={false} />
        <p className="auth-page__switch">
          {t("auth.noAccount")} <Link to="/register">{t("nav.signup")}</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
