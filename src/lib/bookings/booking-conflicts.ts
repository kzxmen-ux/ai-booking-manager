import "server-only";

import { validateUuid } from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";
import type { BookingConflictProvider } from "@/lib/scheduling/types";

import { mapBookingConflictRows } from "./booking-conflicts-core";

export const bookingsConflictProvider: BookingConflictProvider = {
  async listConfirmedBusyRanges(input) {
    if (input.staffMemberIds.length === 0) return new Map();

    const organizationId = validateUuid(input.organizationId);
    const staffMemberIds = input.staffMemberIds.map(validateUuid);
    const startMs = Date.parse(input.startAt);
    const endMs = Date.parse(input.endAt);
    if (
      !organizationId.valid ||
      staffMemberIds.some((id) => !id.valid) ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      startMs >= endMs ||
      endMs - startMs > 61 * 24 * 60 * 60 * 1000
    ) {
      throw new Error("Invalid booking conflict query");
    }

    const validStaffMemberIds = staffMemberIds.map((id) => {
      if (!id.valid) throw new Error("Invalid staff member ID");
      return id.value;
    });

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select("staff_member_id, start_at, end_at")
      .eq("organization_id", organizationId.value)
      .in("staff_member_id", validStaffMemberIds)
      .in("status", ["confirmed", "completed", "no_show"])
      .lt("start_at", input.endAt)
      .gt("end_at", input.startAt)
      .order("start_at", { ascending: true });

    if (error || !Array.isArray(data)) {
      throw new Error("Booking conflicts are unavailable");
    }

    return mapBookingConflictRows(data);
  },
};
