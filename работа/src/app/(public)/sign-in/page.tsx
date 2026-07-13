"use client";

import { useLocale } from "@/i18n/locale-provider";

export default function SignInPage() {
  const { translations } = useLocale();

  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-sm font-semibold text-[var(--color-accent)]">
        {translations.common.development}
      </p>
      <h1 className="mt-3 text-3xl font-semibold">{translations.signIn.title}</h1>
      <p className="mt-4 text-lg leading-8 text-[var(--color-text-muted)]">
        {translations.signIn.description}
      </p>
      <div className="mt-8 border border-dashed border-[var(--color-border)] bg-white p-6 text-[var(--color-text-muted)]">
        {translations.signIn.placeholder}
      </div>
    </section>
  );
}
