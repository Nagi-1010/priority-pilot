/**
 * Date helpers. Due dates are plain `YYYY-MM-DD` strings (Postgres `date`),
 * and "today" is computed in the team's time zone so the dashboard flips at local midnight.
 */

export const TIME_ZONE = "Asia/Riyadh";

/** Arabic text, Gregorian calendar, Latin digits. */
const LOCALE = "ar-u-ca-gregory-nu-latn";

const DAY_MS = 86_400_000;

export function todayISO(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function toUTC(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function addDays(iso: string, days: number): string {
  return new Date(toUTC(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to).getTime() - toUTC(from).getTime()) / DAY_MS);
}

/** Work week Sunday → Saturday containing `iso`. */
export function weekRange(iso: string): { start: string; end: string } {
  const start = addDays(iso, -toUTC(iso).getUTCDay());
  return { start, end: addDays(start, 6) };
}

function format(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options }).format(toUTC(iso));
}

/** "الأربعاء، 25 نوفمبر 2026" */
export function formatLongDate(iso: string): string {
  return format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** "25 نوفمبر" */
export function formatShortDate(iso: string): string {
  return format(iso, { day: "numeric", month: "long" });
}

/** "الأربعاء" */
export function formatWeekday(iso: string): string {
  return format(iso, { weekday: "long" });
}

/** Arabic count of days with the right plural form. */
export function daysLabel(n: number): string {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومين";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يومًا`;
}

/** Short relative label for a due date: "اليوم"، "غدًا"، "بعد 3 أيام"، "متأخرة يومين". */
export function relativeDueLabel(due: string, today: string): string {
  const diff = daysBetween(today, due);
  if (diff === 0) return "اليوم";
  if (diff === 1) return "غدًا";
  if (diff === -1) return "متأخرة منذ أمس";
  if (diff < 0) return `متأخرة ${daysLabel(-diff)}`;
  return `بعد ${daysLabel(diff)}`;
}
