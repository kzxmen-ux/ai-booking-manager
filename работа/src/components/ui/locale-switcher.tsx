"use client";

import { supportedLocales, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/locale-provider";

export function LocaleSwitcher() {
  const { locale, setLocale, translations } = useLocale();

  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)]">
      <span className="sr-only">{translations.navigation.language}</span>
      <select
        aria-label={translations.navigation.language}
        className="rounded-md border border-[var(--color-border)] bg-white px-2 py-1.5 text-sm text-[var(--color-text)] outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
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
