import type { UtcRange } from "@/lib/scheduling/types";

export interface BookingRangeRow {
  end_at: string;
  staff_member_id: string;
  start_at: string;
}

export function mapBookingConflictRows(
  rows: readonly BookingRangeRow[],
): ReadonlyMap<string, readonly UtcRange[]> {
  const ranges = new Map<string, UtcRange[]>();

  for (const row of rows) {
    const startMs = Date.parse(row.start_at);
    const endMs = Date.parse(row.end_at);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
      throw new Error("Invalid booking conflict data");
    }

    const staffRanges = ranges.get(row.staff_member_id) ?? [];
    staffRanges.push({ endMs, startMs });
    ranges.set(row.staff_member_id, staffRanges);
  }

  return ranges;
}
