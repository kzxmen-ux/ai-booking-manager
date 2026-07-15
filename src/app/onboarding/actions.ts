"use server";

import { createOrganization } from "@/lib/organizations/create-organization";
import type { CreateOrganizationInput } from "@/lib/organizations/types";

export async function createOrganizationAction(input: CreateOrganizationInput) {
  return createOrganization(input);
}
