import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { detectSystemLanguage, orderLanguages, persistLanguage, readInitialLanguage, type Language } from "./language";
import { MESSAGES, type Messages } from "./messages";

interface I18nValue {
  language: Language;
  languages: Language[];
  setLanguage: (language: Language) => void;
  t: Messages;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);
  const languages = useMemo(() => orderLanguages(detectSystemLanguage()), []);
  const t = MESSAGES[language];

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    persistLanguage(next);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.description);
  }, [language, t]);

  const value = useMemo(() => ({ language, languages, setLanguage, t }), [language, languages, setLanguage, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used inside I18nProvider.");
  }
  return value;
}
