"use client";

import { supportedLocales, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/locale-provider";

export function LocaleSwitcher() {
  const { locale, setLocale, translations } = useLocale();

  return (
    <label className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--text-secondary)]">
      <span className="sr-only">{translations.navigation.language}</span>
      <select
        aria-label={translations.navigation.language}
        className="min-h-11 max-w-32 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] hover:border-[var(--border-strong)] focus:border-[var(--color-primary-600)]"
        onChange={(event) => setLocale(event.target.value as Locale)}
        value={locale}
      >
        {supportedLocales.map((supportedLocale) => (
          <option key={supportedLocale} value={supportedLocale}>
            {translations.locales[supportedLocale]}
          </option>
        ))}
      </select>
    </label>
  );
}
