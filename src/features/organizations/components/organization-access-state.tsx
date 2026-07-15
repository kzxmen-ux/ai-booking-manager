"use client";

import { CircleAlert, TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { useLocale } from "@/i18n/locale-provider";

interface OrganizationAccessStateProps {
  kind: "resolution-required" | "unavailable";
}

export function OrganizationAccessState({ kind }: OrganizationAccessStateProps) {
  const { translations } = useLocale();
  const isResolutionRequired = kind === "resolution-required";

  return (
    <main className="flex min-h-[calc(100vh-9rem)] items-center justify-center px-4 py-10">
      <EmptyState
        action={undefined}
        description={
          isResolutionRequired
            ? translations.onboarding.resolutionRequiredDescription
            : translations.dashboard.unavailableDescription
        }
        icon={
          isResolutionRequired ? (
            <TriangleAlert aria-hidden="true" className="size-6" />
          ) : (
            <CircleAlert aria-hidden="true" className="size-6" />
          )
        }
        title={
          isResolutionRequired
            ? translations.onboarding.resolutionRequiredTitle
            : translations.dashboard.unavailableTitle
        }
      />
    </main>
  );
}
