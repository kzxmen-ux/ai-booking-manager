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

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:flex-nowrap sm:px-6 lg:px-8">
        <Link
          className="shrink-0 rounded-[var(--radius-sm)] text-sm font-semibold text-[var(--text-primary)]"
          href="/"
        >
          {translations.common.productName}
        </Link>
        <nav aria-label={translations.navigation.navigationLabel} className="flex min-w-0 items-center justify-end gap-1 sm:gap-2">
          <Link
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              buttonStyles({ size: "md", variant: "ghost" }),
              "hidden min-h-11 sm:inline-flex",
              pathname === "/" && "bg-[var(--color-primary-50)] text-[var(--color-primary-800)]",
            )}
            href="/"
          >
            {translations.navigation.home}
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                aria-current={pathname === "/dashboard" ? "page" : undefined}
                className={cn(
                  buttonStyles({ size: "md", variant: "ghost" }),
                  "min-h-11",
                  pathname === "/dashboard" && "bg-[var(--color-primary-50)] text-[var(--color-primary-800)]",
                )}
                href="/dashboard"
              >
                {translations.navigation.dashboard}
              </Link>
              <SignOutButton className="min-h-11 shrink-0" />
            </>
          ) : pathname !== "/sign-in" ? (
            <Link className={buttonStyles({ className: "min-h-11", size: "md" })} href="/sign-in">
              {translations.navigation.signIn}
            </Link>
          ) : null}
          <LocaleSwitcher />
        </nav>
      </div>
    </header>
  );
}
