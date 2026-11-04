import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import "./Home.css";

function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="container not-found">
      <h1 className="not-found__title">404 · {t("notFound.title")}</h1>
      <Link to="/" className="btn btn--secondary">
        {t("notFound.back")}
      </Link>
    </div>
  );
}

export default NotFound;
