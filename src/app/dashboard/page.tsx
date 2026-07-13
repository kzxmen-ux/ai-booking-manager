"use client";

import { useLocale } from "@/i18n/locale-provider";

export default function DashboardPage() {
  const { translations } = useLocale();

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-sm font-semibold text-[var(--color-accent)]">
        {translations.common.development}
      </p>
      <h1 className="mt-3 text-3xl font-semibold">{translations.dashboard.title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--color-text-muted)]">
        {translations.dashboard.description}
      </p>
      <div className="mt-8 border border-dashed border-[var(--color-border)] bg-white p-6 text-[var(--color-text-muted)]">
        {translations.dashboard.placeholder}
      </div>
    </section>
  );
}
