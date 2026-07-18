import "server-only";

import { bookingsConflictProvider } from "@/lib/bookings/booking-conflicts";
import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import { validateUuid } from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";

import {
  generateAvailableStarts,
  normalizeRanges,
  selectBaseRanges,
  subtractRanges,
} from "./availability-core";
import {
  MAXIMUM_BOOKING_WINDOW_DAYS,
  MINIMUM_BOOKING_LEAD_MINUTES,
  SLOT_GRID_MINUTES,
} from "./constants";
import { organizationTimeZoneProvider, systemSchedulingClock } from "./runtime";
import {
  addLocalDays,
  compareLocalDates,
  isoDayOfWeek,
  localPartsForInstant,
  resolveLocalDateTime,
} from "./timezone";
import type {
  AvailabilityQuery,
  AvailableSlot,
  BookingConflictProvider,
  ScheduleExceptionType,
  SchedulingClock,
  UtcRange,
} from "./types";
import { validateLocalDate } from "./validation";

interface WorkingHoursRow {
  day_of_week: number;
  end_time: string;
  staff_member_id: string;
  start_time: string;
}

interface ExceptionRow {
  ends_at: string;
  exception_type: ScheduleExceptionType;
  staff_member_id: string;
  starts_at: string;
}

interface AvailabilityDependencies {
  clock?: SchedulingClock;
  conflictProvider?: BookingConflictProvider;
}

function clipRange(range: UtcRange, boundary: UtcRange): UtcRange | null {
  const clipped = {
    endMs: Math.min(range.endMs, boundary.endMs),
    startMs: Math.max(range.startMs, boundary.startMs),
  };
  return clipped.startMs < clipped.endMs ? clipped : null;
}

function intersects(left: UtcRange, right: UtcRange) {
  return left.startMs < right.endMs && right.startMs < left.endMs;
}

function timeFromMinute(minuteOfDay: number) {
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
  const minutes = String(minuteOfDay % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function isExceptionType(value: unknown): value is ScheduleExceptionType {
  return (
    value === "day_off" ||
    value === "vacation" ||
    value === "temporary_unavailability" ||
    value === "special_working_hours"
  );
}

function mapWorkingHours(rows: unknown): WorkingHoursRow[] | null {
  if (!Array.isArray(rows)) return null;
  const mapped: WorkingHoursRow[] = [];

  for (const value of rows) {
    const row = value as Partial<WorkingHoursRow>;
    if (
      typeof row.staff_member_id !== "string" ||
      typeof row.day_of_week !== "number" ||
      typeof row.start_time !== "string" ||
      typeof row.end_time !== "string"
    ) {
      return null;
    }
    mapped.push(row as WorkingHoursRow);
  }
  return mapped;
}

function mapExceptions(rows: unknown): ExceptionRow[] | null {
  if (!Array.isArray(rows)) return null;
  const mapped: ExceptionRow[] = [];

  for (const value of rows) {
    const row = value as Partial<ExceptionRow>;
    if (
      typeof row.staff_member_id !== "string" ||
      !isExceptionType(row.exception_type) ||
      typeof row.starts_at !== "string" ||
      typeof row.ends_at !== "string" ||
      !Number.isFinite(Date.parse(row.starts_at)) ||
      !Number.isFinite(Date.parse(row.ends_at))
    ) {
      return null;
    }
    mapped.push(row as ExceptionRow);
  }
  return mapped;
}

export async function calculateAvailableSlots(
  query: AvailabilityQuery,
  dependencies: AvailabilityDependencies = {},
): Promise<BusinessSetupResult<AvailableSlot[]>> {
  const serviceId = validateUuid(query.serviceId);
  const staffMemberId = validateUuid(query.staffMemberId);
  const dateFrom = validateLocalDate(query.localDateFrom);
  const dateTo = validateLocalDate(query.localDateTo ?? query.localDateFrom);

  if (!serviceId.valid || !staffMemberId.valid || !dateFrom.valid || !dateTo.valid) {
    return { kind: "invalid-input" };
  }

  const access = await getBusinessSetupContext();
  if (access.kind !== "success") return access;

  const organizationId = access.data.organization.id;
  const timeZone = await organizationTimeZoneProvider.getTimeZone(organizationId);
  const clock = dependencies.clock ?? systemSchedulingClock;
  const now = clock.now();

  if (!Number.isFinite(now.getTime())) return { kind: "invalid-input" };

  const today = localPartsForInstant(now, timeZone).localDate;
  const maximumDate = addLocalDays(today, MAXIMUM_BOOKING_WINDOW_DAYS);
  if (
    compareLocalDates(dateFrom.value, today) < 0 ||
    compareLocalDates(dateTo.value, dateFrom.value) < 0 ||
    compareLocalDates(dateTo.value, maximumDate) > 0
  ) {
    return { kind: "invalid-input" };
  }

  const rangeStart = resolveLocalDateTime(dateFrom.value, "00:00", timeZone);
  const rangeEnd = resolveLocalDateTime(addLocalDays(dateTo.value, 1), "00:00", timeZone);
  if (rangeStart.kind !== "resolved" || rangeEnd.kind !== "resolved") {
    return { kind: "invalid-input" };
  }

  const supabase = await createClient();
  const { data: service, error: serviceError } = await supabase
    .from("services")
    .select("id, duration_minutes, is_active")
    .eq("organization_id", organizationId)
    .eq("id", serviceId.value)
    .maybeSingle();

  if (serviceError) return { kind: mapBusinessSetupDatabaseError(serviceError) };
  if (!service) return { kind: "not-found" };
  if (!service.is_active) return { data: [], kind: "success" };

  const { data: staff, error: staffError } = await supabase
    .from("staff_members")
    .select("id, is_active")
    .eq("organization_id", organizationId)
    .eq("id", staffMemberId.value)
    .maybeSingle();

  if (staffError) return { kind: mapBusinessSetupDatabaseError(staffError) };
  if (!staff) return { kind: "not-found" };
  if (!staff.is_active) return { data: [], kind: "success" };

  const { data: assignment, error: assignmentError } = await supabase
    .from("staff_services")
    .select("is_active")
    .eq("organization_id", organizationId)
    .eq("staff_member_id", staffMemberId.value)
    .eq("service_id", serviceId.value)
    .maybeSingle();

  if (assignmentError) return { kind: mapBusinessSetupDatabaseError(assignmentError) };
  if (!assignment?.is_active) return { data: [], kind: "success" };

  const { data: workingHoursData, error: workingHoursError } = await supabase
    .from("staff_working_hours")
    .select("staff_member_id, day_of_week, start_time, end_time")
    .eq("organization_id", organizationId)
    .eq("staff_member_id", staffMemberId.value)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (workingHoursError) {
    return { kind: mapBusinessSetupDatabaseError(workingHoursError) };
  }

  const { data: exceptionsData, error: exceptionsError } = await supabase
    .from("staff_schedule_exceptions")
    .select("staff_member_id, exception_type, starts_at, ends_at")
    .eq("organization_id", organizationId)
    .eq("staff_member_id", staffMemberId.value)
    .lt("starts_at", rangeEnd.instant.toISOString())
    .gt("ends_at", rangeStart.instant.toISOString())
    .order("starts_at", { ascending: true });

  if (exceptionsError) return { kind: mapBusinessSetupDatabaseError(exceptionsError) };

  const workingHours = mapWorkingHours(workingHoursData);
  const exceptions = mapExceptions(exceptionsData);
  if (!workingHours || !exceptions) return { kind: "unavailable" };

  const conflictProvider = dependencies.conflictProvider ?? bookingsConflictProvider;
  let conflicts: ReadonlyMap<string, readonly UtcRange[]>;
  try {
    conflicts = await conflictProvider.listConfirmedBusyRanges({
      endAt: rangeEnd.instant.toISOString(),
      organizationId,
      staffMemberIds: [staffMemberId.value],
      startAt: rangeStart.instant.toISOString(),
    });
  } catch {
    return { kind: "unavailable" };
  }
  const staffConflicts = normalizeRanges(conflicts.get(staffMemberId.value) ?? []);
  const slots: AvailableSlot[] = [];

  for (
    let localDate = dateFrom.value;
    compareLocalDates(localDate, dateTo.value) <= 0;
    localDate = addLocalDays(localDate, 1)
  ) {
    const dayStart = resolveLocalDateTime(localDate, "00:00", timeZone);
    const nextDayStart = resolveLocalDateTime(addLocalDays(localDate, 1), "00:00", timeZone);
    if (dayStart.kind !== "resolved" || nextDayStart.kind !== "resolved") {
      return { kind: "invalid-input" };
    }

    const dayBoundary = {
      endMs: nextDayStart.instant.getTime(),
      startMs: dayStart.instant.getTime(),
    };
    const weeklyRanges: UtcRange[] = [];

    for (const interval of workingHours) {
      if (interval.day_of_week !== isoDayOfWeek(localDate)) continue;

      const start = resolveLocalDateTime(localDate, interval.start_time.slice(0, 5), timeZone);
      const end = resolveLocalDateTime(localDate, interval.end_time.slice(0, 5), timeZone);
      if (start.kind !== "resolved" || end.kind !== "resolved") {
        return { kind: "invalid-input" };
      }
      weeklyRanges.push({ endMs: end.instant.getTime(), startMs: start.instant.getTime() });
    }

    const specialRanges: UtcRange[] = [];
    const blockingRanges: UtcRange[] = [];
    for (const exception of exceptions) {
      const range = { endMs: Date.parse(exception.ends_at), startMs: Date.parse(exception.starts_at) };
      if (!intersects(range, dayBoundary)) continue;
      const clipped = clipRange(range, dayBoundary);
      if (!clipped) continue;

      if (exception.exception_type === "special_working_hours") {
        specialRanges.push(clipped);
      } else {
        blockingRanges.push(clipped);
      }
    }

    const effectiveRanges = subtractRanges(
      selectBaseRanges(weeklyRanges, specialRanges),
      blockingRanges,
    );
    if (effectiveRanges.length === 0) continue;

    const candidates = [];
    for (let minute = 0; minute < 24 * 60; minute += SLOT_GRID_MINUTES) {
      const resolution = resolveLocalDateTime(localDate, timeFromMinute(minute), timeZone);
      if (resolution.kind !== "resolved") return { kind: "invalid-input" };
      candidates.push({ localMinuteOfDay: minute, startMs: resolution.instant.getTime() });
    }

    const starts = generateAvailableStarts({
      availableRanges: effectiveRanges,
      candidates,
      durationMinutes: service.duration_minutes,
      gridMinutes: SLOT_GRID_MINUTES,
      leadMinutes: MINIMUM_BOOKING_LEAD_MINUTES,
      nowMs: now.getTime(),
      windowEndMs: rangeEnd.instant.getTime() - 1,
    });
    const durationMs = service.duration_minutes * 60 * 1000;

    for (const startMs of starts) {
      const endMs = startMs + durationMs;
      if (staffConflicts.some((range) => intersects({ endMs, startMs }, range))) continue;

      const local = localPartsForInstant(new Date(startMs), timeZone);
      slots.push({
        endAt: new Date(endMs).toISOString(),
        localDate: local.localDate,
        localStartTime: local.localTime,
        staffMemberId: staffMemberId.value,
        startAt: new Date(startMs).toISOString(),
        timeZone,
      });
    }
  }

  slots.sort(
    (left, right) =>
      left.startAt.localeCompare(right.startAt) ||
      left.staffMemberId.localeCompare(right.staffMemberId),
  );
  return { data: slots, kind: "success" };
}
