import "server-only";

import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import {
  validateServiceInput,
  validateUuid,
} from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";

import type {
  Service,
  ServiceInput,
  ServiceLocale,
  ServiceTranslation,
} from "./types";

export const SERVICE_SELECT =
  "id, organization_id, duration_minutes, price_minor, currency, is_active, created_at, updated_at, service_translations(locale, name, description)";

interface ServiceRow {
  created_at: string;
  currency: string;
  duration_minutes: number;
  id: string;
  is_active: boolean;
  organization_id: string;
  price_minor: number | string;
  service_translations: Array<{
    description: string | null;
    locale: string;
    name: string;
  }>;
  updated_at: string;
}

function isServiceLocale(value: string): value is ServiceLocale {
  return value === "ru" || value === "kk";
}

export function mapServiceRows(rows: unknown): Service[] | null {
  if (!Array.isArray(rows)) {
    return null;
  }

  const services: Service[] = [];

  for (const value of rows) {
    const row = value as Partial<ServiceRow>;
    const priceMinor = Number(row.price_minor);

    if (
      typeof row.id !== "string" ||
      typeof row.organization_id !== "string" ||
      typeof row.duration_minutes !== "number" ||
      !Number.isSafeInteger(priceMinor) ||
      row.currency !== "KZT" ||
      typeof row.is_active !== "boolean" ||
      typeof row.created_at !== "string" ||
      typeof row.updated_at !== "string" ||
      !Array.isArray(row.service_translations)
    ) {
      return null;
    }

    const translations: ServiceTranslation[] = [];

    for (const translation of row.service_translations) {
      if (
        !isServiceLocale(translation.locale) ||
        typeof translation.name !== "string" ||
        (translation.description !== null &&
          typeof translation.description !== "string")
      ) {
        return null;
      }

      translations.push({
        description: translation.description,
        locale: translation.locale,
        name: translation.name,
      });
    }

    services.push({
      createdAt: row.created_at,
      currency: "KZT",
      durationMinutes: row.duration_minutes,
      id: row.id,
      isActive: row.is_active,
      organizationId: row.organization_id,
      priceMinor,
      translations,
      updatedAt: row.updated_at,
    });
  }

  return services;
}

export async function listServices(): Promise<BusinessSetupResult<Service[]>> {
  const access = await getBusinessSetupContext();

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select(SERVICE_SELECT)
    .eq("organization_id", access.data.organization.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  const services = mapServiceRows(data);
  return services ? { data: services, kind: "success" } : { kind: "unavailable" };
}

export async function getServiceById(
  serviceId: string,
): Promise<BusinessSetupResult<Service>> {
  const validatedId = validateUuid(serviceId);

  if (!validatedId.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext();

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select(SERVICE_SELECT)
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .maybeSingle();

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  if (!data) {
    return { kind: "not-found" };
  }

  const services = mapServiceRows([data]);
  return services?.[0]
    ? { data: services[0], kind: "success" }
    : { kind: "unavailable" };
}

export async function createService(
  input: ServiceInput,
): Promise<BusinessSetupResult<{ id: string }>> {
  const validated = validateServiceInput(input);

  if (!validated.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_service", {
    p_description_kk: validated.value.translations.kk.description,
    p_description_ru: validated.value.translations.ru.description,
    p_duration_minutes: validated.value.durationMinutes,
    p_is_active: validated.value.isActive,
    p_name_kk: validated.value.translations.kk.name,
    p_name_ru: validated.value.translations.ru.name,
    p_organization_id: access.data.organization.id,
    p_price_minor: validated.value.priceMinor,
  });

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return typeof data === "string"
    ? { data: { id: data }, kind: "success" }
    : { kind: "unavailable" };
}

export async function updateService(
  serviceId: string,
  input: ServiceInput,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(serviceId);
  const validated = validateServiceInput(input);

  if (!validatedId.valid || !validated.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_service", {
    p_description_kk: validated.value.translations.kk.description,
    p_description_ru: validated.value.translations.ru.description,
    p_duration_minutes: validated.value.durationMinutes,
    p_is_active: validated.value.isActive,
    p_name_kk: validated.value.translations.kk.name,
    p_name_ru: validated.value.translations.ru.name,
    p_organization_id: access.data.organization.id,
    p_price_minor: validated.value.priceMinor,
    p_service_id: validatedId.value,
  });

  if (error) {
    return { kind: mapBusinessSetupDatabaseError(error) };
  }

  return data === true ? { data: null, kind: "success" } : { kind: "unavailable" };
}

export async function setServiceActive(
  serviceId: string,
  isActive: boolean,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(serviceId);

  if (!validatedId.valid || typeof isActive !== "boolean") {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext(true);

  if (access.kind !== "success") {
    return access;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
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
