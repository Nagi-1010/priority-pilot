import { msg, type Msg } from "@/i18n/translate";

/**
 * Date helpers (text formatting lives in the translator: `t.date(iso)`). Due dates are plain `YYYY-MM-DD` strings (Postgres `date`),
 * and "today" is computed in the team's time zone so the dashboard flips at local midnight.
 */

export const TIME_ZONE = "Asia/Riyadh";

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

/** Count of days, in the reader's language ("يومين" / "2 days"). */
export function daysLabel(n: number): Msg {
  return msg("time.days", { count: n });
}

/** Short relative label for a due date: "اليوم"، "غدًا"، "بعد 3 أيام"، "متأخرة يومين" / "today", "in 3 days"… */
export function relativeDueLabel(due: string, today: string): Msg {
  const diff = daysBetween(today, due);
  if (diff === 0) return msg("time.today");
  if (diff === 1) return msg("time.tomorrow");
  if (diff === -1) return msg("time.overdueSinceYesterday");
  if (diff < 0) return msg("time.overdueBy", { days: daysLabel(-diff) });
  return msg("time.inDays", { days: daysLabel(diff) });
}
