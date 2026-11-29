import { addDays, todayISO, weekRange } from "@/lib/dashboard/dates";

/**
 * Quick date / reminder choices («اليوم»، «غدًا»، «الأسبوع القادم»، «لاحقًا اليوم»…), in Riyadh time.
 * Riyadh has no daylight saving, so it is always UTC+3.
 */

const RIYADH_OFFSET_H = 3;
const HOUR_MS = 3_600_000;

/** Start of the next work week (Sunday). */
export const nextWeekStart = (today: string) => addDays(weekRange(today).start, 7);

export function duePresets(today: string) {
  return { today, tomorrow: addDays(today, 1), nextWeek: nextWeekStart(today) };
}

/** UTC ISO instant for a Riyadh wall-clock date + "HH:MM". */
export function riyadhInstant(date: string, time: string): string {
  const [h, m] = time.split(":").map(Number);
  return new Date(Date.parse(`${date}T00:00:00Z`) + (h - RIYADH_OFFSET_H) * HOUR_MS + m * 60_000).toISOString();
}

/** Riyadh wall-clock parts of an instant: { date: "YYYY-MM-DD", time: "HH:MM" } (for the inputs). */
export function riyadhParts(iso: string): { date: string; time: string } {
  const local = new Date(Date.parse(iso) + RIYADH_OFFSET_H * HOUR_MS).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

/**
 * Reminder choices. «لاحقًا اليوم» = 3 hours from now on the hour, offered only while it is still
 * before 22:00 the same day; «غدًا» and «الأسبوع القادم» are at 09:00.
 */
export function reminderPresets(now: Date = new Date()) {
  const today = todayISO(now);
  const later = new Date(Math.ceil((now.getTime() + 3 * HOUR_MS) / HOUR_MS) * HOUR_MS);
  const laterParts = riyadhParts(later.toISOString());
  return {
    laterToday: laterParts.date === today && laterParts.time <= "22:00" ? later.toISOString() : null,
    tomorrow: riyadhInstant(addDays(today, 1), "09:00"),
    nextWeek: riyadhInstant(nextWeekStart(today), "09:00"),
  };
}
