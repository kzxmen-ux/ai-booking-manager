import { redirect } from "next/navigation";

import { DashboardPlaceholder } from "@/app/dashboard/dashboard-placeholder";
import { getCurrentOrganization } from "@/lib/organizations/current-organization";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const organization = await getCurrentOrganization();

  if (organization.kind === "unauthenticated") {
    redirect("/sign-in");
  }

  if (organization.kind === "onboarding-required") {
    redirect("/onboarding");
  }

  if (organization.kind === "resolved") {
    return (
      <DashboardPlaceholder
        configured
        organizationName={organization.context.organization.name}
        role={organization.context.membership.role}
      />
    );
  }

  return <DashboardPlaceholder configured={organization.kind !== "configuration-error"} state={organization.kind} />;
}
