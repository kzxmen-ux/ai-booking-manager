"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { buttonStyles } from "@/components/ui/button";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { useLocale } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  isAuthenticated: boolean;
}

export function AppHeader({ isAuthenticated }: Readonly<AppHeaderProps>) {
  const { translations } = useLocale();
  const pathname = usePathname();
  const authenticatedLinks = [
    { href: "/dashboard", label: translations.navigation.dashboard },
    { href: "/services", label: translations.navigation.services },
    { href: "/staff", label: translations.navigation.staff },
  ];

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          className="shrink-0 rounded-[var(--radius-sm)] text-sm font-semibold text-[var(--text-primary)]"
          href="/"
        >
          {translations.common.productName}
        </Link>
        <nav
          aria-label={translations.navigation.navigationLabel}
          className="order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto md:order-none md:w-auto md:flex-1 md:justify-end md:overflow-visible"
        >
          {(isAuthenticated
            ? authenticatedLinks
            : [{ href: "/", label: translations.navigation.home }]
          ).map((link) => (
            <Link
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                buttonStyles({ size: "md", variant: "ghost" }),
                "min-h-11 shrink-0",
                pathname === link.href &&
                  "bg-[var(--color-primary-50)] text-[var(--color-primary-800)]",
              )}
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {isAuthenticated ? (
            <SignOutButton className="min-h-11 shrink-0 px-3" />
          ) : pathname !== "/sign-in" ? (
            <Link
              className={buttonStyles({ className: "min-h-11 px-3", size: "md" })}
              href="/sign-in"
            >
              {translations.navigation.signIn}
            </Link>
          ) : null}
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
}
