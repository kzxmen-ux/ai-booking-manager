"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { createOrganizationAction } from "@/app/onboarding/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/i18n/locale-provider";

const MAX_ORGANIZATION_NAME_LENGTH = 160;
const MAX_DISPLAY_NAME_LENGTH = 80;

type FormStatus =
  | { kind: "error"; message: string }
  | { kind: "success"; message: string }
  | null;

export function OnboardingForm() {
  const router = useRouter();
  const { translations } = useLocale();
  const [organizationName, setOrganizationName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<FormStatus>(null);

  function redirectToDashboard(message: string) {
    setStatus({ kind: "success", message });
    router.refresh();
    window.setTimeout(() => router.replace("/dashboard"), 350);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const name = organizationName.trim();
    const ownerName = displayName.trim();

    if (!name || name.length > MAX_ORGANIZATION_NAME_LENGTH) {
      setStatus({
        kind: "error",
        message: translations.onboarding.errors.invalidOrganizationName,
      });
      return;
    }

    if (ownerName.length > MAX_DISPLAY_NAME_LENGTH) {
      setStatus({
        kind: "error",
        message: translations.onboarding.errors.invalidDisplayName,
      });
      return;
    }

    setIsSubmitting(true);
    setStatus(null);

    try {
      const result = await createOrganizationAction({
        displayName: ownerName || undefined,
        name,
      });

      if (result.kind === "created") {
        redirectToDashboard(translations.onboarding.success);
        return;
      }

      if (result.kind === "already-has-organization") {
        redirectToDashboard(translations.onboarding.alreadyHasOrganization);
        return;
      }

      const messageByResult = {
        "configuration-error": translations.onboarding.configurationError,
        "invalid-display-name": translations.onboarding.errors.invalidDisplayName,
        "invalid-organization-name": translations.onboarding.errors.invalidOrganizationName,
        unauthenticated: translations.onboarding.errors.unavailable,
        unavailable: translations.onboarding.errors.unavailable,
      } as const;

      setStatus({ kind: "error", message: messageByResult[result.kind] });
      setIsSubmitting(false);
    } catch {
      setStatus({ kind: "error", message: translations.onboarding.errors.unavailable });
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-[34rem]">
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-foreground">
            {translations.onboarding.title}
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            {translations.onboarding.description}
          </p>
        </div>

        {status ? (
          <Alert variant={status.kind === "error" ? "error" : "success"}>
            {status.message}
          </Alert>
        ) : null}

        <FormField htmlFor="organization-name" label={translations.onboarding.organizationNameLabel}>
          <Input
            autoComplete="organization"
            disabled={isSubmitting}
            id="organization-name"
            maxLength={MAX_ORGANIZATION_NAME_LENGTH}
            onChange={(event) => setOrganizationName(event.target.value)}
            placeholder={translations.onboarding.organizationNamePlaceholder}
            value={organizationName}
          />
        </FormField>

        <FormField htmlFor="owner-display-name" label={translations.onboarding.displayNameLabel}>
          <Input
            autoComplete="name"
            disabled={isSubmitting}
            id="owner-display-name"
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder={translations.onboarding.displayNamePlaceholder}
            value={displayName}
          />
        </FormField>

        <Button className="w-full" loading={isSubmitting} size="lg" type="submit">
          {isSubmitting ? translations.onboarding.loading : translations.onboarding.submit}
        </Button>
      </form>
    </Card>
  );
}
