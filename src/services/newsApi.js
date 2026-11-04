// Tin tức cho mục Thông tin thị trường (Blog).
// VITE_NEWS_API_URL trả về JSON: { crypto: [{id,title,url}], stocks: [...], energy: [...], commodities: [...] }
// Chưa cấu hình → trả về object rỗng, component tự hiện bài mẫu.

const NEWS_URL = import.meta.env.VITE_NEWS_API_URL;

export function fetchLatestNews(lang = "en") {
  if (!NEWS_URL) return Promise.resolve({});
  return fetch(`${NEWS_URL}?lang=${encodeURIComponent(lang)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .catch(() => ({}));
}
