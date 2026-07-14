import type { User } from "@supabase/supabase-js";

export type OrganizationMemberRole = "owner" | "admin" | "staff";
export type OrganizationMemberStatus = "active" | "inactive";

export interface CurrentOrganizationContext {
  membership: {
    organizationId: string;
    role: OrganizationMemberRole;
  };
  organization: {
    createdByUserId: string;
    id: string;
    name: string;
  };
  user: User;
}

export type CurrentOrganizationResult =
  | { kind: "configuration-error" }
  | { kind: "unauthenticated" }
  | { kind: "onboarding-required"; user: User }
  | { kind: "resolution-required"; user: User }
  | { context: CurrentOrganizationContext; kind: "resolved" }
  | { kind: "unavailable"; user: User };

export interface CreateOrganizationInput {
  displayName?: string;
  name: string;
}

export type CreateOrganizationResult =
  | { kind: "created"; organizationId: string }
  | { kind: "configuration-error" | "unauthenticated" | "unavailable" }
  | {
      kind:
        | "already-has-organization"
        | "invalid-display-name"
        | "invalid-organization-name";
    };
