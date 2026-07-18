import { redirect } from "next/navigation";

import { ServicesView } from "@/features/services/components/services-view";
import { OrganizationAccessState } from "@/features/organizations/components/organization-access-state";
import { getCurrentOrganization } from "@/lib/organizations/current-organization";
import { listServices } from "@/lib/services/services";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const organization = await getCurrentOrganization();

  if (organization.kind === "unauthenticated") redirect("/sign-in");
  if (organization.kind === "onboarding-required") redirect("/onboarding");

  if (organization.kind !== "resolved") {
    return (
      <OrganizationAccessState
        kind={organization.kind === "resolution-required" ? organization.kind : "unavailable"}
      />
    );
  }

  const result = await listServices();

  return (
    <ServicesView
      canManage={organization.context.membership.role === "owner"}
      loadFailed={result.kind !== "success"}
      services={result.kind === "success" ? result.data : []}
    />
  );
}
