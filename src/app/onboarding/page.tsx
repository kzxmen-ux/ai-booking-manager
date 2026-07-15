import { redirect } from "next/navigation";

import { OnboardingForm } from "@/features/organizations/components/onboarding-form";
import { OrganizationAccessState } from "@/features/organizations/components/organization-access-state";
import { getCurrentOrganization } from "@/lib/organizations/current-organization";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const organization = await getCurrentOrganization();

  if (organization.kind === "unauthenticated") {
    redirect("/sign-in");
  }

  if (organization.kind === "resolved") {
    redirect("/dashboard");
  }

  if (organization.kind === "resolution-required" || organization.kind === "unavailable") {
    return <OrganizationAccessState kind={organization.kind} />;
  }

  if (organization.kind === "configuration-error") {
    return <OrganizationAccessState kind="unavailable" />;
  }

  return (
    <main className="flex min-h-[calc(100vh-9rem)] items-center justify-center px-4 py-10">
      <OnboardingForm />
    </main>
  );
}
