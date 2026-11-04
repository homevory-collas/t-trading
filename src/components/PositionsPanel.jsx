// Dưới chart: Lệnh Fixed-Time đang mở / Vị thế MT5 / Lịch sử
import { useState } from "react";
import { useLanguage } from "../hooks/useLanguage.jsx";
import { useAccount } from "../hooks/useAccount.jsx";
import { formatPrice } from "../services/priceApi.js";
import { money, signedMoney, countdown, timeOfDay } from "../services/format.js";

function PositionsPanel({ now }) {
  const { t } = useLanguage();
  const { account, closePosition, positionPL } = useAccount();
  const [tab, setTab] = useState("open");

  const tabs = [
    { id: "open", count: account.contracts.length },
    { id: "positions", count: account.positions.length },
    { id: "history", count: account.history.length },
  ];

  return (
    <div className="positions">
      <div className="chips" role="tablist">
        {tabs.map((tb) => (
          <button key={tb.id} type="button" role="tab" aria-selected={tab === tb.id} className={`chip ${tab === tb.id ? "is-active" : ""}`} onClick={() => setTab(tb.id)}>
            {t(`hub.tabs.${tb.id}`)} <span className="mono">({tb.count})</span>
          </button>
        ))}
      </div>

      <div className="table-wrap">
        {tab === "open" && (
          <table className="table">
            <thead>
              <tr>
                <th>{t("table.instrument")}</th>
                <th>{t("table.direction")}</th>
                <th className="num">{t("table.stake")}</th>
                <th className="num">{t("table.entry")}</th>
                <th className="num">{t("table.timeLeft")}</th>
              </tr>
            </thead>
            <tbody>
              {account.contracts.length === 0 ? (
                <tr>
                  <td colSpan="5" className="table__empty">{t("hub.noContracts")}</td>
                </tr>
              ) : (
                account.contracts.map((c) => (
                  <tr key={c.id}>
                    <td>{c.symbol}</td>
                    <td className={c.direction === "up" ? "up" : "down"}>{c.direction === "up" ? `▲ ${t("ticket.up")}` : `▼ ${t("ticket.down")}`}</td>
                    <td className="num">{money(c.stake)}</td>
                    <td className="num">{formatPrice(c.symbol, c.entry)}</td>
                    <td className="num">{countdown(c.expiresAt - now)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === "positions" && (
          <table className="table">
            <thead>
              <tr>
                <th>{t("table.instrument")}</th>
                <th>{t("table.side")}</th>
                <th className="num">{t("table.volume")}</th>
                <th className="num">{t("table.entry")}</th>
                <th className="num">{t("table.pl")}</th>
                <th className="num">{t("table.action")}</th>
              </tr>
            </thead>
            <tbody>
              {account.positions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table__empty">{t("hub.noPositions")}</td>
                </tr>
              ) : (
                account.positions.map((p) => {
                  const pl = positionPL(p);
                  return (
                    <tr key={p.id}>
                      <td>{p.symbol}</td>
                      <td className={p.side === "buy" ? "up" : "down"}>{p.side === "buy" ? t("ticket.buy") : t("ticket.sell")}</td>
                      <td className="num">{p.volume.toFixed(2)}</td>
                      <td className="num">{formatPrice(p.symbol, p.entry)}</td>
                      <td className={`num ${pl >= 0 ? "up" : "down"}`}>{signedMoney(pl)}</td>
                      <td className="num">
                        <button type="button" className="btn btn--secondary btn--sm" onClick={() => closePosition(p.id)}>
                          {t("table.closeBtn")}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}

        {tab === "history" && (
          <table className="table">
            <thead>
              <tr>
                <th>{t("table.instrument")}</th>
                <th>{t("table.product")}</th>
                <th className="num">{t("table.entry")}</th>
                <th className="num">{t("table.close")}</th>
                <th>{t("table.result")}</th>
                <th className="num">{t("table.pl")}</th>
                <th className="num">{t("table.time")}</th>
              </tr>
            </thead>
            <tbody>
              {account.history.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table__empty">{t("hub.noHistory")}</td>
                </tr>
              ) : (
                account.history.map((h) => (
                  <tr key={`${h.id}-${h.closedAt}`}>
                    <td>{h.symbol}</td>
                    <td>{h.kind === "ft" ? `Fixed-Time · ${h.direction === "up" ? "▲" : "▼"}` : `MT5 · ${h.side}`}</td>
                    <td className="num">{formatPrice(h.symbol, h.entry)}</td>
                    <td className="num">{formatPrice(h.symbol, h.close)}</td>
                    <td>
                      <span className={`badge ${h.result === "won" ? "badge--up" : h.result === "lost" ? "badge--down" : ""}`}>{t(`table.${h.result}`)}</span>
                    </td>
                    <td className={`num ${h.pl >= 0 ? "up" : "down"}`}>{signedMoney(h.pl)}</td>
                    <td className="num">{timeOfDay(h.closedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default PositionsPanel;
