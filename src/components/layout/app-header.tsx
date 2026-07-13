"use client";

import Link from "next/link";

import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { useLocale } from "@/i18n/locale-provider";

export function AppHeader() {
  const { translations } = useLocale();

  return (
    <header className="border-b border-[var(--color-border)] bg-white">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          className="text-sm font-semibold tracking-wide text-[var(--color-text)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          href="/"
        >
          {translations.common.productName}
        </Link>
        <nav aria-label={translations.common.productName} className="flex items-center gap-4">
          <Link className="nav-link" href="/">
            {translations.navigation.home}
          </Link>
          <Link className="nav-link" href="/sign-in">
            {translations.navigation.signIn}
          </Link>
          <Link className="nav-link" href="/dashboard">
            {translations.navigation.dashboard}
          </Link>
          <LocaleSwitcher />
        </nav>
      </div>
    </header>
  );
}
