import "server-only";

import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import {
  validateStaffMemberInput,
  validateStaffMemberUpdateInput,
  validateUuid,
} from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";

import type {
  StaffMember,
  StaffMemberInput,
  StaffMemberUpdateInput,
} from "./types";

const STAFF_SELECT =
  "id, organization_id, display_name, role_title, phone_e164, organization_member_id, is_active, created_at, updated_at";

interface StaffMemberRow {
  created_at: string;
  display_name: string;
  id: string;
  is_active: boolean;
  organization_id: string;
  organization_member_id: string | null;
  phone_e164: string | null;
  role_title: string | null;
  updated_at: string;
}

function mapStaffRows(rows: unknown): StaffMember[] | null {
  if (!Array.isArray(rows)) {
    return null;
  }

  const staff: StaffMember[] = [];

  for (const value of rows) {
    const row = value as Partial<StaffMemberRow>;

    if (
      typeof row.id !== "string" ||
      typeof row.organization_id !== "string" ||
      typeof row.display_name !== "string" ||
      (row.role_title !== null && typeof row.role_title !== "string") ||
      (row.phone_e164 !== null && typeof row.phone_e164 !== "string") ||
      (row.organization_member_id !== null &&
        typeof row.organization_member_id !== "string") ||
      typeof row.is_active !== "boolean" ||
      typeof row.created_at !== "string" ||
      typeof row.updated_at !== "string"
    ) {
      return null;
    }

    staff.push({
      createdAt: row.created_at,
      displayName: row.display_name,
      id: row.id,
      isActive: row.is_active,
      organizationId: row.organization_id,
      organizationMemberId: row.organization_member_id,
      phone: row.phone_e164,
      roleTitle: row.role_title,
      updatedAt: row.updated_at,
    });
  }

  return staff;
}

export async function listStaffMembers(): Promise<BusinessSetupResult<StaffMember[]>> {
  const access = await getBusinessSetupContext();

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .select(STAFF_SELECT)
    .eq("organization_id", access.data.organization.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  const staff = mapStaffRows(data);
  return staff ? { data: staff, kind: "success" } : { kind: "unavailable" };
}

export async function getStaffMemberById(
  staffMemberId: string,
): Promise<BusinessSetupResult<StaffMember>> {
  const validatedId = validateUuid(staffMemberId);

  if (!validatedId.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext();

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .select(STAFF_SELECT)
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .maybeSingle();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  if (!data) {
    return { kind: "not-found" };
  }

  const staff = mapStaffRows([data]);
  return staff?.[0]
    ? { data: staff[0], kind: "success" }
    : { kind: "unavailable" };
}

export async function createStaffMember(
  input: StaffMemberInput,
): Promise<BusinessSetupResult<{ id: string }>> {
  const validated = validateStaffMemberInput(input);

  if (!validated.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .insert({
      display_name: validated.value.displayName,
      is_active: validated.value.isActive,
      organization_id: access.data.organization.id,
      organization_member_id: validated.value.organizationMemberId,
      phone_e164: validated.value.phone,
      role_title: validated.value.roleTitle,
    })
    .select("id")
    .single();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data && typeof data.id === "string"
    ? { data: { id: data.id }, kind: "success" }
    : { kind: "unavailable" };
}

export async function updateStaffMember(
  staffMemberId: string,
  input: StaffMemberUpdateInput,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(staffMemberId);
  const validated = validateStaffMemberUpdateInput(input);

  if (!validatedId.valid || !validated.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .update({
      display_name: validated.value.displayName,
      organization_member_id: validated.value.organizationMemberId,
      phone_e164: validated.value.phone,
      role_title: validated.value.roleTitle,
    })
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .select("id")
    .maybeSingle();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data ? { data: null, kind: "success" } : { kind: "not-found" };
}

export async function setStaffMemberActive(
  staffMemberId: string,
  isActive: boolean,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(staffMemberId);

  if (!validatedId.valid || typeof isActive !== "boolean") {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .update({ is_active: isActive })
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .select("id")
    .maybeSingle();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data ? { data: null, kind: "success" } : { kind: "not-found" };
}
