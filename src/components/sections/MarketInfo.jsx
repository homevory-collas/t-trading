// H5 — Thông tin crypto / cổ phiếu / năng lượng / vật chất (Blog) + FAQ (H6)
// Có VITE_NEWS_API_URL → lấy bài thật từ API tin (services/newsApi.js), chưa có → bài mẫu.
import { useEffect, useState } from "react";
import { useLanguage } from "../../hooks/useLanguage.jsx";
import { fetchLatestNews } from "../../services/newsApi.js";
import SectionHeading from "../SectionHeading.jsx";
import FAQ from "../FAQ.jsx";

const CATEGORIES = ["crypto", "stocks", "energy", "commodities"];

function MarketInfo() {
  const { t, lang } = useLanguage();
  const s = (k) => t(`sections.info.${k}`);
  const [news, setNews] = useState({});

  useEffect(() => {
    let active = true;
    fetchLatestNews(lang).then((data) => {
      if (active) setNews(data);
    });
    // Cleanup: bỏ kết quả nếu component bị gỡ hoặc đổi ngôn ngữ trước khi API trả về
    return () => {
      active = false;
    };
  }, [lang]);

  return (
    <section id="market-info" className="section">
      <SectionHeading level={5} tags={["H5 · Thông tin thị trường (Blog + API tin)", "H6 · FAQ"]} eyebrow={s("eyebrow")} title={s("title1")} tone={s("title2")} />
      <div className="grid-4">
        {CATEGORIES.map((cat) => {
          const articles = news[cat] && news[cat].length ? news[cat].slice(0, 3) : [{ id: 1, title: s("article") }, { id: 2, title: s("article") }, { id: 3, title: s("article") }];
          return (
            <div key={cat} className="card blog-card">
              <div className="blog-card__art" aria-hidden="true" />
              <div className="blog-card__body">
                <span className="info-card__title">{s(`cats.${cat}`)}</span>
                {articles.map((a) => (
                  <span key={a.id} className="blog-card__article">
                    {a.title}
                  </span>
                ))}
                <a href={`#blog-${cat}`} className="info-card__link">
                  {s("all")}
                </a>
              </div>
            </div>
          );
        })}
      </div>
      <FAQ title={s("faqTitle")} items={s("faq")} headingLevel={6} idPrefix="info" />
    </section>
  );
}

export default MarketInfo;
