import "server-only";

import { getCurrentOrganization } from "@/lib/organizations/current-organization";
import type { CurrentOrganizationContext } from "@/lib/organizations/types";

import type { BusinessSetupResult } from "./types";

export async function getBusinessSetupContext(
  ownerOnly = false,
): Promise<BusinessSetupResult<CurrentOrganizationContext>> {
  const organization = await getCurrentOrganization();

  if (organization.kind !== "resolved") {
    return { kind: organization.kind };
  }

  if (ownerOnly && organization.context.membership.role !== "owner") {
    return { kind: "forbidden" };
  }

  return { data: organization.context, kind: "success" };
}
