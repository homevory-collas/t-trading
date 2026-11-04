// Băng giá chạy ngang dưới thanh đầu trang (giá lấy từ usePrices)
import usePrices from "../hooks/usePrices.js";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { formatPrice } from "../services/priceApi.js";
import Delta from "./Delta.jsx";
import "./Ticker.css";

const TICKER_SYMBOLS = ["EUR/USD", "BTC/USD", "ETH/USD", "XAU/USD", "WTI", "NVDA", "GBP/USD", "SOL/USD", "US30", "TSLA", "USD/JPY", "BRENT"];

function Ticker() {
  const { prices } = usePrices();
  const { t } = useLanguage();

  // Nhân đôi danh sách để chạy vòng liền mạch
  const items = [...TICKER_SYMBOLS, ...TICKER_SYMBOLS];

  return (
    <div className="ticker" aria-label={t("ticker.live")}>
      <span className="ticker__label">{t("ticker.live")}</span>
      <div className="ticker__viewport">
        <ul className="ticker__track">
          {items.map((symbol, index) => (
            <li key={`${symbol}-${index}`} className="ticker__item" aria-hidden={index >= TICKER_SYMBOLS.length}>
              <span className="ticker__symbol">{symbol}</span>
              <span className="ticker__price">{formatPrice(symbol, prices[symbol]?.price)}</span>
              <Delta value={prices[symbol]?.change} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default Ticker;
