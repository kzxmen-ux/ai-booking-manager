import type { UtcRange } from "./types";

export interface SlotCandidate {
  localMinuteOfDay: number;
  startMs: number;
}
export function normalizeRanges(ranges: readonly UtcRange[]): UtcRange[] {
  const sorted = ranges
    .filter((range) => range.startMs < range.endMs)
    .map((range) => ({ ...range }))
    .sort((left, right) => left.startMs - right.startMs || left.endMs - right.endMs);
  const normalized: UtcRange[] = [];

  for (const range of sorted) {
    const previous = normalized.at(-1);
    if (!previous || range.startMs > previous.endMs) {
      normalized.push(range);
    } else {
      previous.endMs = Math.max(previous.endMs, range.endMs);
    }
  }

  return normalized;
}

export function subtractRanges(
  availableRanges: readonly UtcRange[],
  blockedRanges: readonly UtcRange[],
): UtcRange[] {
  const blocked = normalizeRanges(blockedRanges);
  let result = normalizeRanges(availableRanges);

  for (const block of blocked) {
    result = result.flatMap((range) => {
      if (block.endMs <= range.startMs || block.startMs >= range.endMs) return [range];

      const pieces: UtcRange[] = [];
      if (block.startMs > range.startMs) {
        pieces.push({ endMs: Math.min(block.startMs, range.endMs), startMs: range.startMs });
      }
      if (block.endMs < range.endMs) {
        pieces.push({ endMs: range.endMs, startMs: Math.max(block.endMs, range.startMs) });
      }
      return pieces;
    });
  }

  return result;
}

export function selectBaseRanges(
  weeklyRanges: readonly UtcRange[],
  specialWorkingRanges: readonly UtcRange[],
) {
  return normalizeRanges(
    specialWorkingRanges.length > 0 ? specialWorkingRanges : weeklyRanges,
  );
}

export function generateAvailableStarts(input: {
  availableRanges: readonly UtcRange[];
  candidates: readonly SlotCandidate[];
  durationMinutes: number;
  gridMinutes: number;
  leadMinutes: number;
  nowMs: number;
  windowEndMs: number;
}) {
  const durationMs = input.durationMinutes * 60 * 1000;
  const earliestStart = input.nowMs + input.leadMinutes * 60 * 1000;
  const starts = new Set<number>();

  for (const candidate of input.candidates) {
    const endMs = candidate.startMs + durationMs;
    const fits = input.availableRanges.some(
      (range) => candidate.startMs >= range.startMs && endMs <= range.endMs,
    );

    if (
      candidate.localMinuteOfDay % input.gridMinutes === 0 &&
      candidate.startMs >= earliestStart &&
      candidate.startMs <= input.windowEndMs &&
      fits
    ) {
      starts.add(candidate.startMs);
    }
  }

  return [...starts].sort((left, right) => left - right);
}
