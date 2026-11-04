// H4 — Thứ hạng User (Ngày / Tuần / Tháng)
import { useState } from "react";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";

const PERIODS = ["day", "week", "month"];
// Dữ liệu mẫu — sau này lấy từ API theo period
const ROWS = [
  { id: 1, user: "[User A]", country: "IN" },
  { id: 2, user: "[User B]", country: "ID" },
  { id: 3, user: "[User C]", country: "IN" },
  { id: 4, user: "[User D]", country: "ID" },
  { id: 5, user: "[User E]", country: "IN" },
];

function Ranking() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.ranking.${k}`);
  const [period, setPeriod] = useState("week");
  const cols = s("cols");

  return (
    <section id="ranking" className="section">
      <SectionHeading level={4} tags={["H4 · Thứ hạng User"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")}>
        <div className="segmented" role="group">
          {PERIODS.map((p) => (
            <button key={p} type="button" className={`segmented__item ${period === p ? "is-active" : ""}`} onClick={() => setPeriod(p)}>
              {s(`periods.${p}`)}
            </button>
          ))}
        </div>
      </SectionHeading>
      <div className="card card--padded table-wrap">
        <table className="table">
          <caption className="caption ranking__caption">{t("common.illustration")}</caption>
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={c} className={i >= 3 ? "num" : ""}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.id}</td>
                <td>{r.user}</td>
                <td>{r.country}</td>
                <td className="num">000</td>
                <td className="num">00%</td>
                <td className="num">[USD 0,000]</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Ranking;
