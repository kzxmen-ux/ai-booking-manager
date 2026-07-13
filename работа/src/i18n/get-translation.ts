import { defaultLocale, type Locale } from "@/i18n/config";
import { kk } from "@/i18n/locales/kk";
import { ru } from "@/i18n/locales/ru";
import type { TranslationDictionary } from "@/i18n/locales/types";

const dictionaries: Record<Locale, TranslationDictionary> = { kk, ru };

export function getTranslation(locale: Locale = defaultLocale) {
  return dictionaries[locale];
}
