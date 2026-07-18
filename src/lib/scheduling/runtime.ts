import "server-only";

import { ORGANIZATION_TIME_ZONE } from "./constants";
import type {
  BookingConflictProvider,
  OrganizationTimeZoneProvider,
  SchedulingClock,
} from "./types";

export const systemSchedulingClock: SchedulingClock = {
  now: () => new Date(),
};
export const organizationTimeZoneProvider: OrganizationTimeZoneProvider = {
  async getTimeZone() {
    return ORGANIZATION_TIME_ZONE;
  },
};

export const emptyBookingConflictProvider: BookingConflictProvider = {
  async listConfirmedBusyRanges() {
    return new Map();
  },
};
