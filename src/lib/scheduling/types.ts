export type ScheduleExceptionType =
  | "day_off"
  | "vacation"
  | "temporary_unavailability"
  | "special_working_hours";

export interface WeeklyScheduleIntervalInput {
  dayOfWeek: number;
  endTime: string;
  startTime: string;
}

export interface WeeklyScheduleInterval extends WeeklyScheduleIntervalInput {
  id: string;
}

export interface ScheduleExceptionInput {
  endsAt: string;
  reason?: string | null;
  startsAt: string;
  type: ScheduleExceptionType;
}

export interface ScheduleException extends ScheduleExceptionInput {
  id: string;
  reason: string | null;
  staffMemberId: string;
}

export interface AvailabilityQuery {
  localDateFrom: string;
  localDateTo?: string;
  serviceId: string;
  staffMemberId: string;
}

export interface AvailableSlot {
  endAt: string;
  localDate: string;
  localStartTime: string;
  staffMemberId: string;
  startAt: string;
  timeZone: string;
}

export interface UtcRange {
  endMs: number;
  startMs: number;
}

export interface BookingConflictProvider {
  listConfirmedBusyRanges(input: {
    endAt: string;
    organizationId: string;
    staffMemberIds: string[];
    startAt: string;
  }): Promise<ReadonlyMap<string, readonly UtcRange[]>>;
}

export interface SchedulingClock {
  now(): Date;
}

export interface OrganizationTimeZoneProvider {
  getTimeZone(organizationId: string): Promise<string>;
}
