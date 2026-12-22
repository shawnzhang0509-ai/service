import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { translations, type Lang, type TKey } from '@/i18n/translations';

const KEY = 'nz-trade-hub-lang';

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  t: (key) => key,
});

/** What they picked before, else the first of the browser's languages we speak. */
function firstLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // private window: ask the browser instead
  }
  const known = navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find((l) => l === 'zh' || l === 'en');
  return known === 'zh' ? 'zh' : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(firstLang);

  // Screen readers, the browser's translate offer and the choice of Chinese font all go by this.
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en-NZ';
  }, [lang]);

  const setLang = useCallback((newLang: Lang) => {
    setLangState(newLang);
    try {
      localStorage.setItem(KEY, newLang);
    } catch {
      // private window: the choice lasts until the page closes
    }
  }, []);

  const t = useCallback((key: TKey) => translations[lang][key] ?? key, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
