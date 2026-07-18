interface LocalDateTimeParts {
  day: number;
  hour: number;
  minute: number;
  month: number;
  second: number;
  year: number;
}
export type LocalDateTimeResolution =
  | { instant: Date; kind: "resolved" }
  | { kind: "ambiguous" | "invalid" | "nonexistent" };

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string) {
  const cached = formatterCache.get(timeZone);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat("en-CA", {
    calendar: "iso8601",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    numberingSystem: "latn",
    second: "2-digit",
    timeZone,
    year: "numeric",
  });
  formatterCache.set(timeZone, formatter);
  return formatter;
}

function partsAt(instantMs: number, timeZone: string): LocalDateTimeParts {
  const parts = getFormatter(timeZone).formatToParts(new Date(instantMs));
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return {
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    month: values.month,
    second: values.second,
    year: values.year,
  };
}

function sameParts(left: LocalDateTimeParts, right: LocalDateTimeParts) {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute &&
    left.second === right.second
  );
}

function offsetAt(instantMs: number, timeZone: string) {
  const local = partsAt(instantMs, timeZone);
  const representedAsUtc = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );
  return representedAsUtc - Math.trunc(instantMs / 1000) * 1000;
}

function parseLocalDateTime(localDate: string, localTime: string): LocalDateTimeParts | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate) || !/^\d{2}:\d{2}$/.test(localTime)) {
    return null;
  }

  const [year, month, day] = localDate.split("-").map(Number);
  const [hour, minute] = localTime.split(":").map(Number);
  const validationDate = new Date(Date.UTC(year, month - 1, day, hour, minute));

  if (
    validationDate.getUTCFullYear() !== year ||
    validationDate.getUTCMonth() !== month - 1 ||
    validationDate.getUTCDate() !== day ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return { day, hour, minute, month, second: 0, year };
}

export function resolveLocalDateTime(
  localDate: string,
  localTime: string,
  timeZone: string,
): LocalDateTimeResolution {
  const requested = parseLocalDateTime(localDate, localTime);
  if (!requested) return { kind: "invalid" };

  try {
    const localAsUtc = Date.UTC(
      requested.year,
      requested.month - 1,
      requested.day,
      requested.hour,
      requested.minute,
    );
    const offsets = new Set<number>();

    for (const hours of [-36, -24, -12, 0, 12, 24, 36]) {
      offsets.add(offsetAt(localAsUtc + hours * 60 * 60 * 1000, timeZone));
    }

    const candidates = [...offsets]
      .map((offset) => localAsUtc - offset)
      .filter((candidate) => sameParts(partsAt(candidate, timeZone), requested));
    const uniqueCandidates = [...new Set(candidates)].sort((left, right) => left - right);

    if (uniqueCandidates.length === 0) return { kind: "nonexistent" };
    if (uniqueCandidates.length > 1) return { kind: "ambiguous" };

    return { instant: new Date(uniqueCandidates[0]), kind: "resolved" };
  } catch {
    return { kind: "invalid" };
  }
}

export function localPartsForInstant(instant: Date, timeZone: string) {
  const parts = partsAt(instant.getTime(), timeZone);
  const pad = (value: number) => String(value).padStart(2, "0");

  return {
    localDate: `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`,
    localTime: `${pad(parts.hour)}:${pad(parts.minute)}`,
  };
}

export function addLocalDays(localDate: string, days: number) {
  const [year, month, day] = localDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function compareLocalDates(left: string, right: string) {
  return left.localeCompare(right);
}

export function isoDayOfWeek(localDate: string) {
  const [year, month, day] = localDate.split("-").map(Number);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}
