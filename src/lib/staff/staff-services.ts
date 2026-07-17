import "server-only";

import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import { validateUuid } from "@/lib/business-setup/validation";
import {
  mapServiceRows,
  SERVICE_SELECT,
} from "@/lib/services/services";
import type { Service } from "@/lib/services/types";
import { createClient } from "@/lib/supabase/server";

async function organizationResourcesExist(
  organizationId: string,
  serviceId: string,
  staffMemberId: string,
) {
  const supabase = await createClient();
  const { data: staff, error: staffError } = await supabase
    .from("staff_members")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("id", staffMemberId)
    .maybeSingle();

  if (staffError) {
    return { kind: mapBusinessSetupDatabaseError(staffError) } as const;
  }

  if (!staff) {
    return { kind: "not-found" } as const;
  }

  const { data: service, error: serviceError } = await supabase
    .from("services")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("id", serviceId)
    .maybeSingle();

  if (serviceError) {
    return { kind: mapBusinessSetupDatabaseError(serviceError) } as const;
  }

  return service ? ({ kind: "success" } as const) : ({ kind: "not-found" } as const);
}

export async function assignServiceToStaff(
  staffMemberId: string,
  serviceId: string,
): Promise<BusinessSetupResult<null>> {
  const validatedStaffId = validateUuid(staffMemberId);
  const validatedServiceId = validateUuid(serviceId);

  if (!validatedStaffId.valid || !validatedServiceId.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const organizationId = access.data.organization.id;
  const resources = await organizationResourcesExist(
    organizationId,
    validatedServiceId.value,
    validatedStaffId.value,
  );

  if (resources.kind !== "success") {
    return resources;
  }

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("staff_services")
    .select("is_active")
    .eq("organization_id", organizationId)
    .eq("staff_member_id", validatedStaffId.value)
    .eq("service_id", validatedServiceId.value)
    .maybeSingle();

  if (existingError) {
    return { kind: mapBusinessSetupDatabaseError(existingError) };
  }

  if (existing?.is_active === true) {
    return { kind: "conflict" };
  }

  const mutation = existing
    ? supabase
        .from("staff_services")
        .update({ is_active: true })
        .eq("organization_id", organizationId)
        .eq("staff_member_id", validatedStaffId.value)
        .eq("service_id", validatedServiceId.value)
        .select("service_id")
        .maybeSingle()
    : supabase
        .from("staff_services")
        .insert({
          is_active: true,
          organization_id: organizationId,
          service_id: validatedServiceId.value,
          staff_member_id: validatedStaffId.value,
        })
        .select("service_id")
        .single();

  const { data, error } = await mutation;

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data ? { data: null, kind: "success" } : { kind: "unavailable" };
}

export async function removeServiceFromStaff(
  staffMemberId: string,
  serviceId: string,
): Promise<BusinessSetupResult<null>> {
  const validatedStaffId = validateUuid(staffMemberId);
  const validatedServiceId = validateUuid(serviceId);

  if (!validatedStaffId.valid || !validatedServiceId.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_services")
    .update({ is_active: false })
    .eq("organization_id", access.data.organization.id)
    .eq("staff_member_id", validatedStaffId.value)
    .eq("service_id", validatedServiceId.value)
    .eq("is_active", true)
    .select("service_id")
    .maybeSingle();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data ? { data: null, kind: "success" } : { kind: "not-found" };
}

export async function listAssignedServices(
  staffMemberId: string,
): Promise<BusinessSetupResult<Service[]>> {
  const validatedStaffId = validateUuid(staffMemberId);

  if (!validatedStaffId.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext();

  if (access.kind !== "success") {
    return access;
  }

  const organizationId = access.data.organization.id;
  const supabase = await createClient();
  const { data: staff, error: staffError } = await supabase
    .from("staff_members")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("id", validatedStaffId.value)
    .maybeSingle();

  if (staffError) {
    return { kind: mapBusinessSetupDatabaseError(staffError) };
  }

  if (!staff) {
    return { kind: "not-found" };
  }

  const { data: assignments, error: assignmentsError } = await supabase
    .from("staff_services")
    .select("service_id")
    .eq("organization_id", organizationId)
    .eq("staff_member_id", validatedStaffId.value)
    .eq("is_active", true);

  if (assignmentsError) {
    return { kind: mapBusinessSetupDatabaseError(assignmentsError) };
  }

  const serviceIds = (assignments ?? []).map((assignment) => assignment.service_id);

  if (serviceIds.length === 0) {
    return { data: [], kind: "success" };
  }

  const { data: servicesData, error: servicesError } = await supabase
    .from("services")
    .select(SERVICE_SELECT)
    .eq("organization_id", organizationId)
    .in("id", serviceIds)
    .order("created_at", { ascending: false });

  if (servicesError) {
    return { kind: mapBusinessSetupDatabaseError(servicesError) };
  }

  const services = mapServiceRows(servicesData);
  return services ? { data: services, kind: "success" } : { kind: "unavailable" };
}
