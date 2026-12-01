// Ngôn ngữ dùng chung toàn trang (sổ tay React mục 12: useContext).
// Bấm đổi ngôn ngữ là toàn bộ nội dung trang chính và khu giao dịch đổi theo.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en from "../locales/en.js";
import hi from "../locales/hi.js";
import id from "../locales/id.js";
import ja from "../locales/ja.js";
import ko from "../locales/ko.js";

export const LANGUAGES = [
  { code: "en", label: "English", dict: en },
  { code: "ja", label: "日本語", dict: ja },
  { code: "ko", label: "한국어", dict: ko },
  { code: "hi", label: "हिन्दी", dict: hi },
  { code: "id", label: "Indonesia", dict: id },
];

const STORAGE_KEY = "tt-lang";
const LanguageContext = createContext(null);

// Lấy giá trị theo đường dẫn "hero.title1"
function getByPath(obj, path) {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function readSavedLang() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((l) => l.code === saved) ? saved : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readSavedLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Trình duyệt chặn lưu trữ: bỏ qua, ngôn ngữ vẫn đổi trong phiên này
    }
  }, [lang]);

  const dict = useMemo(() => LANGUAGES.find((l) => l.code === lang).dict, [lang]);

  // t("hero.title1") → chuỗi theo ngôn ngữ đang chọn, thiếu thì lấy tiếng Anh
  const t = useCallback(
    (path) => {
      const value = getByPath(dict, path);
      return value === undefined ? getByPath(en, path) ?? path : value;
    },
    [dict]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
