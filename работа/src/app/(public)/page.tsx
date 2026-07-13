"use client";

import Link from "next/link";

import { useLocale } from "@/i18n/locale-provider";

export default function LandingPage() {
  const { translations } = useLocale();

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(17rem,0.8fr)] lg:px-8 lg:py-24">
      <div className="max-w-2xl">
        <p className="mb-4 text-sm font-semibold text-[var(--color-accent)]">
          {translations.landing.eyebrow}
        </p>
        <h1 className="text-4xl font-semibold leading-tight text-[var(--color-text)] sm:text-5xl">
          {translations.landing.title}
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--color-text-muted)]">
          {translations.landing.description}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="button-primary" href="/sign-in">
            {translations.landing.primaryAction}
          </Link>
          <Link className="button-secondary" href="/dashboard">
            {translations.landing.secondaryAction}
          </Link>
        </div>
      </div>
      <aside className="grid content-start gap-4" aria-label={translations.common.development}>
        <section className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <p className="text-sm font-semibold text-[var(--color-accent)]">
            {translations.common.development}
          </p>
          <h2 className="mt-3 text-xl font-semibold">{translations.landing.scopeTitle}</h2>
          <p className="mt-3 leading-7 text-[var(--color-text-muted)]">
            {translations.landing.scopeDescription}
          </p>
        </section>
        <section className="border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="text-xl font-semibold">{translations.landing.localeTitle}</h2>
          <p className="mt-3 leading-7 text-[var(--color-text-muted)]">
            {translations.landing.localeDescription}
          </p>
        </section>
      </aside>
    </section>
  );
}
