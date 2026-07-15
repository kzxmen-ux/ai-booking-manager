"use client";

import { Building2, CircleAlert, TriangleAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useLocale } from "@/i18n/locale-provider";
import type { OrganizationMemberRole } from "@/lib/organizations/types";

interface DashboardPlaceholderProps {
  configured: boolean;
  organizationName?: string;
  role?: OrganizationMemberRole;
  state?: "configuration-error" | "resolution-required" | "unavailable";
}

export function DashboardPlaceholder({
  configured,
  organizationName,
  role,
  state,
}: Readonly<DashboardPlaceholderProps>) {
  const { translations } = useLocale();

  const content = (() => {
    if (!configured || state === "configuration-error") {
      return (
        <EmptyState
          description={translations.dashboard.configurationRequired}
          icon={<CircleAlert aria-hidden="true" className="size-6" />}
          title={translations.dashboard.nextStep}
        />
      );
    }

    if (state === "resolution-required") {
      return (
        <EmptyState
          description={translations.dashboard.resolutionRequiredDescription}
          icon={<TriangleAlert aria-hidden="true" className="size-6" />}
          title={translations.dashboard.resolutionRequiredTitle}
        />
      );
    }

    if (state === "unavailable") {
      return (
        <EmptyState
          description={translations.dashboard.unavailableDescription}
          icon={<CircleAlert aria-hidden="true" className="size-6" />}
          title={translations.dashboard.unavailableTitle}
        />
      );
    }

    return (
      <Card className="max-w-2xl">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-success-50)] text-[var(--color-success-700)]">
            <Building2 aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0 space-y-3">
            <div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                {translations.dashboard.organizationLabel}
              </p>
              <p className="mt-1 break-words text-lg font-semibold text-[var(--text-primary)]">
                {organizationName}
              </p>
            </div>
            {role ? (
              <p className="text-sm text-[var(--text-secondary)]">
                {translations.dashboard.roleLabel}: {translations.dashboard.roles[role]}
              </p>
            ) : null}
          </div>
        </div>
        <div className="mt-5 border-t border-[var(--border)] pt-5">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {translations.dashboard.setupReadyTitle}
          </p>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            {translations.dashboard.setupReadyDescription}
          </p>
        </div>
      </Card>
    );
  })();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <PageHeader
        description={translations.dashboard.description}
        title={translations.dashboard.title}
      />

      <div className="mt-8">{content}</div>
    </section>
  );
}
