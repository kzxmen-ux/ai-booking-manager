import assert from "node:assert/strict";
import test from "node:test";

import {
  generateAvailableStarts,
  normalizeRanges,
  selectBaseRanges,
  subtractRanges,
} from "../src/lib/scheduling/availability-core.ts";
import {
  addLocalDays,
  localPartsForInstant,
  resolveLocalDateTime,
} from "../src/lib/scheduling/timezone.ts";

const minute = 60 * 1000;
const at = (minutes) => minutes * minute;

test("range normalization safely unions overlapping blocking exceptions", () => {
  assert.deepEqual(
    normalizeRanges([
      { startMs: at(60), endMs: at(180) },
      { startMs: at(120), endMs: at(240) },
      { startMs: at(240), endMs: at(300) },
    ]),
    [{ startMs: at(60), endMs: at(300) }],
  );
});
test("blocking exceptions subtract partial and overlapping time", () => {
  assert.deepEqual(
    subtractRanges(
      [{ startMs: at(540), endMs: at(1080) }],
      [
        { startMs: at(600), endMs: at(720) },
        { startMs: at(660), endMs: at(780) },
      ],
    ),
    [
      { startMs: at(540), endMs: at(600) },
      { startMs: at(780), endMs: at(1080) },
    ],
  );
});

test("special working hours replace recurring weekly hours", () => {
  assert.deepEqual(
    selectBaseRanges(
      [{ startMs: at(540), endMs: at(1080) }],
      [{ startMs: at(720), endMs: at(900) }],
    ),
    [{ startMs: at(720), endMs: at(900) }],
  );
});

test("weekly hours remain the base when no special hours exist", () => {
  assert.deepEqual(
    selectBaseRanges([{ startMs: at(540), endMs: at(1080) }], []),
    [{ startMs: at(540), endMs: at(1080) }],
  );
});

test("15-minute starts and exact non-grid service duration are supported", () => {
  const starts = generateAvailableStarts({
    availableRanges: [{ startMs: at(540), endMs: at(660) }],
    candidates: [
      { localMinuteOfDay: 540, startMs: at(540) },
      { localMinuteOfDay: 550, startMs: at(550) },
      { localMinuteOfDay: 555, startMs: at(555) },
      { localMinuteOfDay: 615, startMs: at(615) },
    ],
    durationMinutes: 50,
    gridMinutes: 15,
    leadMinutes: 0,
    nowMs: 0,
    windowEndMs: at(1440),
  });

  assert.deepEqual(starts, [at(540), at(555)]);
});

test("service duration cannot bridge a break or exceed an interval", () => {
  const starts = generateAvailableStarts({
    availableRanges: [
      { startMs: at(540), endMs: at(600) },
      { startMs: at(630), endMs: at(720) },
    ],
    candidates: [
      { localMinuteOfDay: 570, startMs: at(570) },
      { localMinuteOfDay: 630, startMs: at(630) },
      { localMinuteOfDay: 675, startMs: at(675) },
    ],
    durationMinutes: 60,
    gridMinutes: 15,
    leadMinutes: 0,
    nowMs: 0,
    windowEndMs: at(1440),
  });

  assert.deepEqual(starts, [at(630)]);
});

test("60-minute lead time is enforced from the injected clock", () => {
  const starts = generateAvailableStarts({
    availableRanges: [{ startMs: at(0), endMs: at(300) }],
    candidates: [
      { localMinuteOfDay: 150, startMs: at(150) },
      { localMinuteOfDay: 165, startMs: at(165) },
    ],
    durationMinutes: 30,
    gridMinutes: 15,
    leadMinutes: 60,
    nowMs: at(100),
    windowEndMs: at(300),
  });

  assert.deepEqual(starts, [at(165)]);
});

test("future window boundary rejects candidate starts beyond the limit", () => {
  const starts = generateAvailableStarts({
    availableRanges: [{ startMs: at(0), endMs: at(300) }],
    candidates: [
      { localMinuteOfDay: 180, startMs: at(180) },
      { localMinuteOfDay: 195, startMs: at(195) },
    ],
    durationMinutes: 15,
    gridMinutes: 15,
    leadMinutes: 0,
    nowMs: 0,
    windowEndMs: at(180),
  });

  assert.deepEqual(starts, [at(180)]);
});

test("Asia/Almaty conversion is deterministic and ignores process timezone", () => {
  const resolved = resolveLocalDateTime("2026-08-03", "09:00", "Asia/Almaty");
  assert.equal(resolved.kind, "resolved");
  assert.equal(resolved.instant.toISOString(), "2026-08-03T04:00:00.000Z");
  assert.deepEqual(localPartsForInstant(resolved.instant, "Asia/Almaty"), {
    localDate: "2026-08-03",
    localTime: "09:00",
  });
});

test("nonexistent DST local time fails closed", () => {
  assert.deepEqual(resolveLocalDateTime("2026-03-08", "02:30", "America/New_York"), {
    kind: "nonexistent",
  });
});

test("ambiguous DST local time fails closed", () => {
  assert.deepEqual(resolveLocalDateTime("2026-11-01", "01:30", "America/New_York"), {
    kind: "ambiguous",
  });
});

test("local date arithmetic supports the centralized 60-day window", () => {
  assert.equal(addLocalDays("2026-07-18", 60), "2026-09-16");
});

test("same inputs produce the same deterministic slot result", () => {
  const input = {
    availableRanges: [{ startMs: at(540), endMs: at(720) }],
    candidates: [
      { localMinuteOfDay: 540, startMs: at(540) },
      { localMinuteOfDay: 555, startMs: at(555) },
    ],
    durationMinutes: 45,
    gridMinutes: 15,
    leadMinutes: 60,
    nowMs: at(400),
    windowEndMs: at(1440),
  };

  assert.deepEqual(generateAvailableStarts(input), generateAvailableStarts(input));
});
