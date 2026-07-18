import {
  MAXIMUM_EXCEPTION_REASON_LENGTH,
  MAXIMUM_WEEKLY_INTERVALS,
} from "./constants";
import type {
  ScheduleExceptionInput,
  ScheduleExceptionType,
  WeeklyScheduleIntervalInput,
} from "./types";

const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const EXCEPTION_TYPES = new Set<ScheduleExceptionType>([
  "day_off",
  "vacation",
  "temporary_unavailability",
  "special_working_hours",
]);

export type SchedulingValidationResult<T> =
  | { valid: false }
  | { valid: true; value: T };

export function timeToMinute(value: string): number | null {
  if (!LOCAL_TIME_PATTERN.test(value)) return null;

  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
export function validateLocalDate(value: unknown): SchedulingValidationResult<string> {
  if (typeof value !== "string" || !LOCAL_DATE_PATTERN.test(value)) {
    return { valid: false };
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? { valid: true, value }
    : { valid: false };
}

export function validateWeeklySchedule(
  input: unknown,
): SchedulingValidationResult<WeeklyScheduleIntervalInput[]> {
  if (!Array.isArray(input) || input.length > MAXIMUM_WEEKLY_INTERVALS) {
    return { valid: false };
  }

  const normalized: WeeklyScheduleIntervalInput[] = [];

  for (const value of input) {
    if (!value || typeof value !== "object") return { valid: false };

    const candidate = value as Partial<WeeklyScheduleIntervalInput>;
    const startMinute =
      typeof candidate.startTime === "string" ? timeToMinute(candidate.startTime) : null;
    const endMinute =
      typeof candidate.endTime === "string" ? timeToMinute(candidate.endTime) : null;

    if (
      !Number.isInteger(candidate.dayOfWeek) ||
      (candidate.dayOfWeek ?? 0) < 1 ||
      (candidate.dayOfWeek ?? 0) > 7 ||
      startMinute === null ||
      endMinute === null ||
      startMinute >= endMinute
    ) {
      return { valid: false };
    }

    normalized.push({
      dayOfWeek: candidate.dayOfWeek as number,
      endTime: candidate.endTime as string,
      startTime: candidate.startTime as string,
    });
  }

  normalized.sort(
    (left, right) =>
      left.dayOfWeek - right.dayOfWeek ||
      (timeToMinute(left.startTime) ?? 0) - (timeToMinute(right.startTime) ?? 0),
  );

  for (let index = 1; index < normalized.length; index += 1) {
    const previous = normalized[index - 1];
    const current = normalized[index];

    if (
      previous.dayOfWeek === current.dayOfWeek &&
      (timeToMinute(current.startTime) ?? 0) < (timeToMinute(previous.endTime) ?? 0)
    ) {
      return { valid: false };
    }
  }

  return { valid: true, value: normalized };
}

export function validateScheduleException(
  input: unknown,
): SchedulingValidationResult<ScheduleExceptionInput> {
  if (!input || typeof input !== "object") return { valid: false };

  const candidate = input as Partial<ScheduleExceptionInput>;
  const startsAt = typeof candidate.startsAt === "string" ? Date.parse(candidate.startsAt) : NaN;
  const endsAt = typeof candidate.endsAt === "string" ? Date.parse(candidate.endsAt) : NaN;
  const normalizedReason =
    typeof candidate.reason === "string" ? candidate.reason.trim() || null : candidate.reason ?? null;

  if (
    !candidate.type ||
    !EXCEPTION_TYPES.has(candidate.type) ||
    !Number.isFinite(startsAt) ||
    !Number.isFinite(endsAt) ||
    startsAt >= endsAt ||
    (normalizedReason !== null &&
      (typeof normalizedReason !== "string" ||
        normalizedReason.length > MAXIMUM_EXCEPTION_REASON_LENGTH))
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      endsAt: new Date(endsAt).toISOString(),
      reason: normalizedReason,
      startsAt: new Date(startsAt).toISOString(),
      type: candidate.type,
    },
  };
}
