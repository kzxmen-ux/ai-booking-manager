import "server-only";

import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import { validateUuid } from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";

import { organizationTimeZoneProvider } from "./runtime";
import { localPartsForInstant } from "./timezone";
import type {
  ScheduleException,
  ScheduleExceptionInput,
  ScheduleExceptionType,
  WeeklyScheduleInterval,
  WeeklyScheduleIntervalInput,
} from "./types";
import { validateScheduleException, validateWeeklySchedule } from "./validation";

interface WeeklyScheduleRow {
  day_of_week: number;
  end_time: string;
  id: string;
  start_time: string;
}
interface ScheduleExceptionRow {
  ends_at: string;
  exception_type: string;
  id: string;
  reason: string | null;
  staff_member_id: string;
  starts_at: string;
}

function isExceptionType(value: string): value is ScheduleExceptionType {
  return (
    value === "day_off" ||
    value === "vacation" ||
    value === "temporary_unavailability" ||
    value === "special_working_hours"
  );
}

function mapWeeklyRows(rows: unknown): WeeklyScheduleInterval[] | null {
  if (!Array.isArray(rows)) return null;

  const mapped: WeeklyScheduleInterval[] = [];
  for (const value of rows) {
    const row = value as Partial<WeeklyScheduleRow>;
    if (
      typeof row.id !== "string" ||
      typeof row.day_of_week !== "number" ||
      typeof row.start_time !== "string" ||
      typeof row.end_time !== "string"
    ) {
      return null;
    }
    mapped.push({
      dayOfWeek: row.day_of_week,
      endTime: row.end_time.slice(0, 5),
      id: row.id,
      startTime: row.start_time.slice(0, 5),
    });
  }
  return mapped;
}

function mapExceptionRows(rows: unknown): ScheduleException[] | null {
  if (!Array.isArray(rows)) return null;

  const mapped: ScheduleException[] = [];
  for (const value of rows) {
    const row = value as Partial<ScheduleExceptionRow>;
    if (
      typeof row.id !== "string" ||
      typeof row.staff_member_id !== "string" ||
      typeof row.exception_type !== "string" ||
      !isExceptionType(row.exception_type) ||
      typeof row.starts_at !== "string" ||
      typeof row.ends_at !== "string" ||
      (row.reason !== null && typeof row.reason !== "string")
    ) {
      return null;
    }
    mapped.push({
      endsAt: row.ends_at,
      id: row.id,
      reason: row.reason,
      staffMemberId: row.staff_member_id,
      startsAt: row.starts_at,
      type: row.exception_type,
    });
  }
  return mapped;
}

async function staffExists(organizationId: string, staffMemberId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("id", staffMemberId)
    .maybeSingle();

  if (error) return { kind: mapBusinessSetupDatabaseError(error) } as const;
  return data ? ({ kind: "success" } as const) : ({ kind: "not-found" } as const);
}

function specialHoursUseOneLocalDate(input: ScheduleExceptionInput, timeZone: string) {
  if (input.type !== "special_working_hours") return true;

  const startDate = localPartsForInstant(new Date(input.startsAt), timeZone).localDate;
  const endDate = localPartsForInstant(
    new Date(new Date(input.endsAt).getTime() - 1),
    timeZone,
  ).localDate;
  return startDate === endDate;
}

export async function listWeeklySchedule(
  staffMemberId: string,
): Promise<BusinessSetupResult<WeeklyScheduleInterval[]>> {
  const validatedId = validateUuid(staffMemberId);
  if (!validatedId.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext();
  if (access.kind !== "success") return access;

  const exists = await staffExists(access.data.organization.id, validatedId.value);
  if (exists.kind !== "success") return exists;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_working_hours")
    .select("id, day_of_week, start_time, end_time")
    .eq("organization_id", access.data.organization.id)
    .eq("staff_member_id", validatedId.value)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true })
    .order("id", { ascending: true });

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  const schedule = mapWeeklyRows(data);
  return schedule ? { data: schedule, kind: "success" } : { kind: "unavailable" };
}

export async function replaceWeeklySchedule(
  staffMemberId: string,
  intervals: WeeklyScheduleIntervalInput[],
): Promise<BusinessSetupResult<{ count: number }>> {
  const validatedId = validateUuid(staffMemberId);
  const validated = validateWeeklySchedule(intervals);
  if (!validatedId.valid || !validated.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const exists = await staffExists(access.data.organization.id, validatedId.value);
  if (exists.kind !== "success") return exists;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("replace_staff_weekly_schedule", {
    p_intervals: validated.value.map((interval) => ({
      day_of_week: interval.dayOfWeek,
      end_time: interval.endTime,
      start_time: interval.startTime,
    })),
    p_staff_member_id: validatedId.value,
  });

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return typeof data === "number"
    ? { data: { count: data }, kind: "success" }
    : { kind: "unavailable" };
}

export async function listScheduleExceptions(
  staffMemberId: string,
): Promise<BusinessSetupResult<ScheduleException[]>> {
  const validatedId = validateUuid(staffMemberId);
  if (!validatedId.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext();
  if (access.kind !== "success") return access;

  const exists = await staffExists(access.data.organization.id, validatedId.value);
  if (exists.kind !== "success") return exists;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_schedule_exceptions")
    .select("id, staff_member_id, exception_type, starts_at, ends_at, reason")
    .eq("organization_id", access.data.organization.id)
    .eq("staff_member_id", validatedId.value)
    .order("starts_at", { ascending: true })
    .order("id", { ascending: true });

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  const exceptions = mapExceptionRows(data);
  return exceptions ? { data: exceptions, kind: "success" } : { kind: "unavailable" };
}

export async function createScheduleException(
  staffMemberId: string,
  input: ScheduleExceptionInput,
): Promise<BusinessSetupResult<{ id: string }>> {
  const validatedId = validateUuid(staffMemberId);
  const validated = validateScheduleException(input);
  if (!validatedId.valid || !validated.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const exists = await staffExists(access.data.organization.id, validatedId.value);
  if (exists.kind !== "success") return exists;

  const timeZone = await organizationTimeZoneProvider.getTimeZone(
    access.data.organization.id,
  );
  if (!specialHoursUseOneLocalDate(validated.value, timeZone)) {
    return { kind: "invalid-input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_schedule_exceptions")
    .insert({
      ends_at: validated.value.endsAt,
      exception_type: validated.value.type,
      organization_id: access.data.organization.id,
      reason: validated.value.reason,
      staff_member_id: validatedId.value,
      starts_at: validated.value.startsAt,
    })
    .select("id")
    .single();

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return data && typeof data.id === "string"
    ? { data: { id: data.id }, kind: "success" }
    : { kind: "unavailable" };
}

export async function updateScheduleException(
  exceptionId: string,
  input: ScheduleExceptionInput,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(exceptionId);
  const validated = validateScheduleException(input);
  if (!validatedId.valid || !validated.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const timeZone = await organizationTimeZoneProvider.getTimeZone(
    access.data.organization.id,
  );
  if (!specialHoursUseOneLocalDate(validated.value, timeZone)) {
    return { kind: "invalid-input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_schedule_exceptions")
    .update({
      ends_at: validated.value.endsAt,
      exception_type: validated.value.type,
      reason: validated.value.reason,
      starts_at: validated.value.startsAt,
    })
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .select("id")
    .maybeSingle();

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return data ? { data: null, kind: "success" } : { kind: "not-found" };
}

export async function deleteScheduleException(
  exceptionId: string,
): Promise<BusinessSetupResult<null>> {
  const validatedId = validateUuid(exceptionId);
  if (!validatedId.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_schedule_exceptions")
    .delete()
    .eq("organization_id", access.data.organization.id)
    .eq("id", validatedId.value)
    .select("id")
    .maybeSingle();

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return data ? { data: null, kind: "success" } : { kind: "not-found" };
}
