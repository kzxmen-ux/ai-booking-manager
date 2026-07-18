import "server-only";

import { ORGANIZATION_TIME_ZONE } from "./constants";
import type { OrganizationTimeZoneProvider, SchedulingClock } from "./types";

export const systemSchedulingClock: SchedulingClock = {
  now: () => new Date(),
};
export const organizationTimeZoneProvider: OrganizationTimeZoneProvider = {
  async getTimeZone() {
    return ORGANIZATION_TIME_ZONE;
  },
};
