// H5 — Nền tảng livestream: khung phát + lịch phát (H6)
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import SectionHeading from "../SectionHeading.jsx";
import Icon from "../Icon.jsx";

const CATS = ["all", "forex", "gold", "crypto", "qa"];
// Lịch mẫu — sau này lấy từ API livestream
const SCHEDULE = [
  { id: 1, time: "13:30", cat: "forex", title: "[London open · Forex]", meta: "[Host] · English" },
  { id: 2, time: "15:00", cat: "gold", title: "[Gold weekly outlook]", meta: "[Host] · हिन्दी" },
  { id: 3, time: "19:00", cat: "crypto", title: "[Crypto market recap]", meta: "[Host] · Indonesia" },
  { id: 4, time: "20:30", cat: "forex", title: "[US data release]", meta: "[Host] · English" },
  { id: 5, time: "21:30", cat: "qa", title: "[Platform Q&A]", meta: "[Host] · English" },
];

function Livestream() {
  const { t } = useLanguage();
  const s = (k) => t(`sections.live.${k}`);
  const [cat, setCat] = useState("all");
  const [reminders, setReminders] = useState([]);

  const list = SCHEDULE.filter((item) => cat === "all" || item.cat === cat);

  function toggleReminder(id) {
    setReminders((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  }

  return (
    <section id="livestream" className="section">
      <SectionHeading level={5} tags={["H5 · Nền tảng livestream", "H6 · lịch phát"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")}>
        <div className="chips">
          {CATS.map((c) => (
            <button key={c} type="button" className={`chip ${cat === c ? "is-active" : ""}`} onClick={() => setCat(c)}>
              {s(`cats.${c}`)}
            </button>
          ))}
        </div>
      </SectionHeading>

      <div className="live">
        <div className="card live__player">
          <div className="live__screen">
            <div className="live__badges">
              <span className="badge badge--down badge--dot">{s("live")}</span>
              <span className="badge">
                <Icon name="eye" size={14} /> [0,000] {s("watching")}
              </span>
            </div>
            <button type="button" className="live__play" aria-label={s("play")}>
              <Icon name="play" size={28} />
            </button>
          </div>
          <div className="live__meta">
            <div className="live__meta-text">
              <span className="info-card__title">{s("streamTitle")}</span>
              <span className="caption">{s("host")}</span>
            </div>
            <Link to="/#hub" className="btn btn--jade btn--sm">
              <Icon name="candles" size={16} />
              {s("openHub")}
            </Link>
          </div>
        </div>

        <div className="card info-card">
          <h6 className="info-card__title">{s("upcoming")}</h6>
          <ul className="schedule">
            {list.map((item) => (
              <li key={item.id}>
                <span className="schedule__time">{item.time}</span>
                <span className="schedule__text">
                  <span className="info-card__title">{item.title}</span>
                  <span className="caption">{item.meta}</span>
                </span>
                <button type="button" aria-pressed={reminders.includes(item.id)} aria-label={s("remind")} className={`icon-btn ${reminders.includes(item.id) ? "is-on" : ""}`} onClick={() => toggleReminder(item.id)}>
                  <Icon name="bell" size={18} />
                </button>
              </li>
            ))}
          </ul>
          <p className="caption">{s("note")}</p>
        </div>
      </div>
    </section>
  );
}

export default Livestream;
