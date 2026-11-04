// Cột phải: chọn sản phẩm (Fixed-Time / MT5 Margin / Futures / Bot) + phiếu lệnh tương ứng
import { Link } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import FixedTimeTicket from "./FixedTimeTicket.jsx";
import MarginTicket from "./MarginTicket.jsx";
import BotTicket from "./BotTicket.jsx";

const PRODUCTS = ["ft", "mt5", "fut", "bot"];

function OrderPanel({ prices }) {
  const { t } = useLanguage();
  const { product, setProduct } = useTrading();
  const { mode, user, canTrade } = useAccount();

  return (
    <aside className="order-panel">
      <div className="segmented segmented--block order-panel__products" role="tablist">
        {PRODUCTS.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={product === p} className={`segmented__item ${product === p ? "is-active" : ""}`} onClick={() => setProduct(p)}>
            {t(`hub.products.${p}`)}
          </button>
        ))}
      </div>

      {mode === "real" && !canTrade && (
        <div className="order-panel__notice">
          <p>{user ? t("hub.realEmpty") : t("hub.realLocked")}</p>
          {user ? (
            <a href="#guides" className="btn btn--jade btn--sm">{t("hub.deposit")}</a>
          ) : (
            <Link to="/login" className="btn btn--jade btn--sm">{t("nav.login")}</Link>
          )}
        </div>
      )}

      {product === "ft" && <FixedTimeTicket />}
      {product === "mt5" && <MarginTicket prices={prices} />}
      {product === "fut" && <MarginTicket prices={prices} futures />}
      {product === "bot" && <BotTicket />}
    </aside>
  );
}

export default OrderPanel;
