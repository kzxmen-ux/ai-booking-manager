"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { defaultLocale, type Locale } from "@/i18n/config";
import { getTranslation } from "@/i18n/get-translation";
import type { TranslationDictionary } from "@/i18n/locales/types";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  translations: TranslationDictionary;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [locale, setLocale] = useState<Locale>(defaultLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(
    () => ({ locale, setLocale, translations: getTranslation(locale) }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }

  return context;
}
