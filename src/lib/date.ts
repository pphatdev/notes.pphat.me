/** Calendar-day helpers. Days are plain `YYYY-MM-DD` strings in the app's timezone. */

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True for a real calendar day written as YYYY-MM-DD.
 */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * Today's date in `timeZone` (IANA name), as YYYY-MM-DD.
 */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * Shift a YYYY-MM-DD day by `days` (may be negative).
 */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Short calendar day: "Dec 4", or "Dec 4, 2025" when not in `today`'s year.
 */
export function shortDay(day: string, today: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(day.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}),
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * Full calendar day for headings: "Saturday, December 5".
 */
export function longDay(day: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

/**
 * Short relative time for a timestamp: "just now", "5m ago", "2h ago", "Yesterday",
 * else "Dec 4" (or "Dec 4, 2025" for another year). Calendar days use `timeZone`.
 */
export function relativeTime(iso: string, timeZone: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
  if (Number.isNaN(seconds)) return "";
  const thenDay = todayIn(timeZone, then);
  const nowDay = todayIn(timeZone, now);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (thenDay === nowDay) return `${Math.floor(seconds / 3600)}h ago`;
  if (thenDay === addDays(nowDay, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    ...(thenDay.slice(0, 4) !== nowDay.slice(0, 4) ? { year: "numeric" } : {}),
  }).format(then);
}

/**
 * Human label for a day relative to `today`: "Today", "Yesterday", "Tomorrow", else "Fri 5 Dec".
 * The year is added when it differs from today's.
 */
export function dayLabel(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  if (day === addDays(today, 1)) return "Tomorrow";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatToParts(new Date(`${day}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const label = `${part("weekday")} ${part("day")} ${part("month")}`;
  return day.slice(0, 4) === today.slice(0, 4) ? label : `${label} ${part("year")}`;
}
