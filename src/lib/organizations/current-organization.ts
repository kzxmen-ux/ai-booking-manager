import "server-only";

import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";

import type {
  CurrentOrganizationContext,
  CurrentOrganizationResult,
  OrganizationMemberRole,
} from "./types";

interface MembershipRow {
  organization_id: string;
  role: OrganizationMemberRole;
}

interface OrganizationRow {
  created_by_user_id: string;
  id: string;
  name: string;
}

function isOrganizationMemberRole(value: string): value is OrganizationMemberRole {
  return value === "owner" || value === "admin" || value === "staff";
}

export async function getCurrentOrganization(): Promise<CurrentOrganizationResult> {
  const currentUser = await getCurrentUser();

  if (!currentUser.configured) {
    return { kind: "configuration-error" };
  }

  if (!currentUser.user) {
    return { kind: "unauthenticated" };
  }

  const supabase = await createClient();
  const { data: memberships, error: membershipsError } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", currentUser.user.id)
    .eq("status", "active")
    .limit(2);

  if (membershipsError || !memberships) {
    return { kind: "unavailable", user: currentUser.user };
  }

  const activeMemberships = memberships as MembershipRow[];

  if (activeMemberships.length === 0) {
    return { kind: "onboarding-required", user: currentUser.user };
  }

  if (activeMemberships.length !== 1) {
    return { kind: "resolution-required", user: currentUser.user };
  }

  const membership = activeMemberships[0];

  if (!isOrganizationMemberRole(membership.role)) {
    return { kind: "unavailable", user: currentUser.user };
  }

  const { data: organization, error: organizationError } = await supabase
    .from("organizations")
    .select("id, name, created_by_user_id")
    .eq("id", membership.organization_id)
    .maybeSingle();

  if (organizationError || !organization) {
    return { kind: "unavailable", user: currentUser.user };
  }

  const organizationRow = organization as OrganizationRow;
  const context: CurrentOrganizationContext = {
    membership: {
      organizationId: membership.organization_id,
      role: membership.role,
    },
    organization: {
      createdByUserId: organizationRow.created_by_user_id,
      id: organizationRow.id,
      name: organizationRow.name,
    },
    user: currentUser.user,
  };

  return { context, kind: "resolved" };
}
