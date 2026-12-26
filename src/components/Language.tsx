"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { interfaceChinese, type CopyKey } from "@/data/interface.zh-CN";
import type { Locale } from "@/lib/locale";
import { Dropdown } from "./Dropdown";
const LanguageContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
}>({ locale: "en", setLocale: () => {} });
const KEY = "midnight-arcana.locale.v1";
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {}
    setLocale(
      saved === "en" || saved === "zh-CN"
        ? saved
        : navigator.language.toLowerCase().startsWith("zh")
          ? "zh-CN"
          : "en",
    );
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(KEY, locale);
    } catch {}
  }, [locale, ready]);
  useEffect(() => {
    if (!ready) return;
    if (/^\/history\/[^/]+/.test(pathname)) return;
    if (pathname.startsWith('/rituals')) {
      document.title = locale === 'en' ? 'Past Rituals · Midnight Arcana' : '过往解读 · 午夜塔罗';
      document.querySelector('meta[name=description]')?.setAttribute('content', locale === 'en' ? 'Look back at the readings saved on this device.' : '回顾保存在此设备上的解读。');
      return;
    }
    if (pathname.startsWith('/terms')) {
      document.title = locale === 'en' ? 'Terms & Privacy · Midnight Arcana' : '条款与隐私 · 午夜塔罗';
      document.querySelector('meta[name=description]')?.setAttribute('content', locale === 'en' ? 'Terms of use, disclaimers, and how your data is handled.' : '使用条款、免责声明，以及数据处理方式。');
      return;
    }
    if (pathname === '/history' || pathname === '/history/') {
      document.title = locale === 'en' ? 'History & Stories · Midnight Arcana' : '历史与故事 · 午夜塔罗';
      document.querySelector('meta[name=description]')?.setAttribute('content', locale === 'en' ? 'Discover the history, art, and symbolism behind all 78 tarot cards.' : '探索78张塔罗牌背后的历史、艺术与象征。');
      return;
    }
    document.title =
      locale === "en"
        ? pathname.startsWith("/cards")
          ? "The Deck · Midnight Arcana"
          : "Midnight Arcana — A Moment with the Cards"
        : pathname.startsWith("/cards")
          ? "塔罗牌库 · 午夜塔罗"
          : "午夜塔罗 — 与牌相伴的片刻";
    document
      .querySelector("meta[name=description]")
      ?.setAttribute(
        "content",
        locale === "en"
          ? "Explore three-card, five-card, Celtic Cross and annual tarot spreads with all 78 cards. Available offline."
          : "从三张牌、五张牌、凯尔特十字或年度牌阵中获得启发。探索全部78张牌的正逆位含义与相互联系，支持离线使用。",
      );
  }, [locale, pathname, ready]);
  return (
    <LanguageContext.Provider value={{ locale, setLocale }}>
      <a
        className="fixed left-4 top-4 z-50 -translate-y-24 rounded bg-gold px-5 py-3 text-sm text-ink focus:translate-y-0"
        href="#main"
      >
        {locale === "en" ? "Skip to content" : "跳转到正文"}
      </a>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  const value = useContext(LanguageContext);
  return {
    ...value,
    copy: (key: CopyKey) =>
      value.locale === "en" ? key : interfaceChinese[key],
    t: (en: string, zh: string) => (value.locale === "en" ? en : zh),
  };
}
export function LanguageSwitch() {
  const { locale, setLocale } = useLanguage();
  return <Dropdown<Locale> compact label="Language / 语言" value={locale} onChange={setLocale}
    options={[{ value: "en", label: "English" }, { value: "zh-CN", label: "简体中文" }]} />;
}
