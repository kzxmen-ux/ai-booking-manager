"use client";

import { CheckCircle2, Settings2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { useLocale } from "@/i18n/locale-provider";

interface DashboardPlaceholderProps {
  configured: boolean;
  email?: string;
}

export function DashboardPlaceholder({ configured, email }: Readonly<DashboardPlaceholderProps>) {
  const { translations } = useLocale();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <PageHeader
        action={configured ? <SignOutButton /> : undefined}
        description={translations.dashboard.description}
        eyebrow={<Badge variant="primary">{translations.common.development}</Badge>}
        title={translations.dashboard.title}
      />

      {!configured ? (
        <div className="mt-8">
          <EmptyState
            description={translations.dashboard.configurationRequired}
            icon={<Settings2 aria-hidden="true" className="size-6" />}
            title={translations.dashboard.nextStep}
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-success-50)] text-[var(--color-success-700)]">
                <CheckCircle2 aria-hidden="true" className="size-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--text-secondary)]">{translations.dashboard.emailLabel}</p>
                <p className="mt-1 break-all text-base font-medium text-[var(--text-primary)]">{email}</p>
              </div>
            </div>
          </Card>
          <Card className="lg:col-span-4">
            <p className="text-sm font-medium text-[var(--text-secondary)]">{translations.dashboard.nextStep}</p>
            <p className="mt-2 text-base font-semibold text-[var(--text-primary)]">{translations.dashboard.setupTitle}</p>
          </Card>
          <EmptyState
            description={translations.dashboard.setupDescription}
            icon={<Settings2 aria-hidden="true" className="size-6" />}
            title={translations.dashboard.setupTitle}
          />
          <Card className="lg:col-span-4">
            <h2 className="text-lg font-semibold">{translations.dashboard.nextStep}</h2>
            <ol className="mt-4 grid gap-3">
              {translations.dashboard.setupItems.map((item, index) => (
                <li className="flex items-start gap-3 text-sm leading-5 text-[var(--text-secondary)]" key={item}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-secondary)]">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      )}
    </section>
  );
}
