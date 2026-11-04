// Cột trái khu giao dịch: danh sách mã theo nhóm, tìm kiếm, bấm để xem chart
import { useMemo, useState } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useTrading } from "../hooks/useTrading.jsx";
import { INSTRUMENTS, formatPrice } from "../services/priceApi.js";
import Sparkline from "./Sparkline.jsx";
import Delta from "./Delta.jsx";
import Icon from "./Icon.jsx";

const CATEGORIES = [
  { id: "forex", label: "Forex" },
  { id: "crypto", label: "Crypto" },
  { id: "stocks", label: "Stocks" },
  { id: "energy", label: "Energy" },
  { id: "commodities", label: "Commod." },
  { id: "indices", label: "Indices" },
];

function Watchlist({ prices }) {
  const { t } = useLanguage();
  const { symbol, setSymbol } = useTrading();
  const [category, setCategory] = useState("forex");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return INSTRUMENTS.filter((i) => i.symbol.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));
    return INSTRUMENTS.filter((i) => i.category === category);
  }, [category, query]);

  return (
    <aside className="watchlist" aria-label={t("hub.markets")}>
      <div className="field__control watchlist__search">
        <Icon name="search" size={16} />
        <input type="search" placeholder={t("hub.search")} aria-label={t("hub.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={`chip ${category === c.id && !query ? "is-active" : ""}`} onClick={() => { setCategory(c.id); setQuery(""); }}>
            {c.label}
          </button>
        ))}
      </div>
      <ul className="watchlist__list">
        {rows.map((inst) => {
          const p = prices[inst.symbol];
          return (
            <li key={inst.symbol}>
              <button type="button" className={`market-row ${symbol === inst.symbol ? "is-selected" : ""}`} onClick={() => setSymbol(inst.symbol)}>
                <span className="market-row__name">
                  <span className="market-row__symbol">{inst.symbol}</span>
                  <span className="caption">{inst.name}</span>
                </span>
                <Sparkline values={p.history} />
                <span className="market-row__price">
                  <span className="mono">{formatPrice(inst.symbol, p.price)}</span>
                  <Delta value={p.change} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export default Watchlist;
