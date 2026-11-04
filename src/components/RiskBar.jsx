// Thanh cảnh báo rủi ro ghim ở đáy mọi trang (position: fixed)
import { useLanguage } from "../hooks/useLanguage.jsx";
import Icon from "./Icon.jsx";
import "./RiskBar.css";

function RiskBar() {
  const { t } = useLanguage();
  return (
    <div className="risk-bar" role="note">
      <Icon name="alert" size={16} />
      <strong>{t("riskBar.label")}</strong>
      <span>{t("riskBar.text")}</span>
    </div>
  );
}

export default RiskBar;
