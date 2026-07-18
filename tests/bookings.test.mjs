import assert from "node:assert/strict";
import test from "node:test";

import { mapBookingConflictRows } from "../src/lib/bookings/booking-conflicts-core.ts";

test("booking conflicts are grouped by staff with half-open ranges", () => {
  const result = mapBookingConflictRows([
    {
      end_at: "2026-08-01T06:00:00.000Z",
      staff_member_id: "staff-a",
      start_at: "2026-08-01T05:00:00.000Z",
    },
    {
      end_at: "2026-08-01T07:00:00.000Z",
      staff_member_id: "staff-b",
      start_at: "2026-08-01T06:00:00.000Z",
    },
  ]);

  assert.deepEqual(result.get("staff-a"), [
    {
      endMs: Date.parse("2026-08-01T06:00:00.000Z"),
      startMs: Date.parse("2026-08-01T05:00:00.000Z"),
    },
  ]);
  assert.equal(result.size, 2);
});

test("malformed booking conflict data fails closed", () => {
  assert.throws(() =>
    mapBookingConflictRows([
      {
        end_at: "2026-08-01T05:00:00.000Z",
        staff_member_id: "staff-a",
        start_at: "2026-08-01T06:00:00.000Z",
      },
    ]),
  );
});
