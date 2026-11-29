import { addDays, daysBetween } from "@/lib/dashboard/dates";

/** Repeating to-dos (To Do style). Pure: the server action decides when to call it. */

export const REPEAT_UNITS = ["day", "week", "month", "year"] as const;
export type RepeatUnit = (typeof REPEAT_UNITS)[number];

export type Repeat = {
  unit: RepeatUnit;
  /** Every N units (1–99). */
  every: number;
  /** Weeks only: days it falls on, 0 = Sunday … 6 = Saturday; null = the anchor's weekday. */
  days: number[] | null;
};

export const REPEAT_PRESETS = ["daily", "weekdays", "weekly", "monthly", "yearly"] as const;
export type RepeatPreset = (typeof REPEAT_PRESETS)[number];

/** Saudi work week: Sunday → Thursday. */
export const WORK_DAYS = [0, 1, 2, 3, 4];

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

export function presetRepeat(preset: RepeatPreset, anchor: string): Repeat {
  switch (preset) {
    case "daily":
      return { unit: "day", every: 1, days: null };
    case "weekdays":
      return { unit: "week", every: 1, days: WORK_DAYS };
    case "weekly":
      return { unit: "week", every: 1, days: [weekday(anchor)] };
    case "monthly":
      return { unit: "month", every: 1, days: null };
    case "yearly":
      return { unit: "year", every: 1, days: null };
  }
}

/** Which preset a rule is (for its label), or "custom". */
export function repeatPreset(r: Repeat): RepeatPreset | "custom" {
  if (r.every !== 1) return "custom";
  if (r.unit === "day") return "daily";
  if (r.unit === "month") return "monthly";
  if (r.unit === "year") return "yearly";
  const days = normDays(r.days);
  if (!days || days.length === 1) return "weekly";
  if (days.join() === WORK_DAYS.join()) return "weekdays";
  return "custom";
}

function normDays(days: number[] | null): number[] | null {
  if (!days?.length) return null;
  return [...new Set(days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b);
}

/** `iso` + n months, keeping the day of month when it exists (31 Jan + 1 → 28/29 Feb). */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  const year = Math.floor(total / 12);
  const month = total - year * 12; // 0-based
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(d, last))).toISOString().slice(0, 10);
}

/** The occurrence right after `from`. */
export function nextAfter(r: Repeat, from: string): string {
  const every = Math.max(1, Math.trunc(r.every) || 1);
  switch (r.unit) {
    case "day":
      return addDays(from, every);
    case "month":
      return addMonths(from, every);
    case "year":
      return addMonths(from, 12 * every);
    case "week": {
      const days = normDays(r.days);
      const dow = weekday(from);
      if (!days) return addDays(from, 7 * every);
      const later = days.find((d) => d > dow);
      if (later !== undefined) return addDays(from, later - dow);
      // First listed day of the week `every` weeks on (weeks start on Sunday).
      return addDays(from, 7 * every - dow + days[0]);
    }
  }
}

/**
 * The next due date: the first occurrence after the current due date (or today when there is
 * none) that is not in the past, so finishing a daily to-do that is 10 days late gives today,
 * not another late one. Monthly/yearly rules count from the anchor so the day of month holds.
 */
export function nextDueDate(r: Repeat, anchor: string, today: string): string {
  const monthly = r.unit === "month" || r.unit === "year";
  const step = r.unit === "year" ? 12 * r.every : r.every;
  let next = anchor;
  for (let k = 1; k <= 5000; k++) {
    next = monthly ? addMonths(anchor, step * k) : nextAfter(r, next);
    if (next >= today) return next;
  }
  return next;
}

export type RepeatingTodo = {
  id: string;
  done: boolean;
  due_date: string | null;
  start_date: string | null;
  remind_at: string | null;
  repeat_unit: RepeatUnit | null;
  repeat_every: number;
  repeat_days: number[] | null;
};

export const repeatOf = (t: Pick<RepeatingTodo, "repeat_unit" | "repeat_every" | "repeat_days">): Repeat | null =>
  t.repeat_unit ? { unit: t.repeat_unit, every: t.repeat_every, days: t.repeat_days } : null;

/**
 * Dates of the to-do that follows a repeating one when it is completed, or null when none must be
 * created: not repeating, it was already done (double click), or its follower already exists
 * (done → undo → done). The database also has a unique (user_id, repeat_source_id) index for races.
 */
export function nextRepeatDates(
  todo: RepeatingTodo,
  today: string,
  followerExists: boolean,
): { due_date: string; start_date: string | null; remind_at: string | null } | null {
  const rule = repeatOf(todo);
  if (!rule || todo.done || followerExists) return null;
  const anchor = todo.due_date ?? today;
  const due = nextDueDate(rule, anchor, today);
  const shift = daysBetween(anchor, due);
  return {
    due_date: due,
    start_date: todo.start_date ? addDays(todo.start_date, shift) : null,
    remind_at: todo.remind_at ? new Date(Date.parse(todo.remind_at) + shift * 86_400_000).toISOString() : null,
  };
}
