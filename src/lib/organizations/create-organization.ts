import "server-only";

import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";

import type {
  CreateOrganizationInput,
  CreateOrganizationResult,
} from "./types";

const MAX_DISPLAY_NAME_LENGTH = 80;
const MAX_ORGANIZATION_NAME_LENGTH = 160;

function normalizeOptionalText(value: string | undefined) {
  if (value === undefined) {
    return { valid: true as const, value: null };
  }

  const normalizedValue = value.trim();

  if (normalizedValue.length === 0) {
    return { valid: true as const, value: null };
  }

  if (normalizedValue !== value || normalizedValue.length > MAX_DISPLAY_NAME_LENGTH) {
    return { valid: false as const, value: null };
  }

  return { valid: true as const, value: normalizedValue };
}

function normalizeOrganizationName(value: string) {
  const normalizedValue = value.trim();

  if (
    normalizedValue.length === 0 ||
    normalizedValue !== value ||
    normalizedValue.length > MAX_ORGANIZATION_NAME_LENGTH
  ) {
    return { valid: false as const, value: null };
  }

  return { valid: true as const, value: normalizedValue };
}

function mapCreateOrganizationError(message: string): CreateOrganizationResult {
  switch (message) {
    case "ORGANIZATION_ALREADY_EXISTS":
      return { kind: "already-has-organization" };
    case "INVALID_DISPLAY_NAME":
      return { kind: "invalid-display-name" };
    case "INVALID_ORGANIZATION_NAME":
      return { kind: "invalid-organization-name" };
    default:
      return { kind: "unavailable" };
  }
}

export async function createOrganization(
  input: CreateOrganizationInput,
): Promise<CreateOrganizationResult> {
  const organizationName = normalizeOrganizationName(input.name);

  if (!organizationName.valid) {
    return { kind: "invalid-organization-name" };
  }

  const displayName = normalizeOptionalText(input.displayName);

  if (!displayName.valid) {
    return { kind: "invalid-display-name" };
  }

  const currentUser = await getCurrentUser();

  if (!currentUser.configured) {
    return { kind: "configuration-error" };
  }

  if (!currentUser.user) {
    return { kind: "unauthenticated" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_organization", {
    p_display_name: displayName.value,
    p_name: organizationName.value,
  });

  if (error || typeof data !== "string") {
    return error ? mapCreateOrganizationError(error.message) : { kind: "unavailable" };
  }

  return { kind: "created", organizationId: data };
}
