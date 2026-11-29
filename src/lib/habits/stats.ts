import { addDays, weekRange } from "@/lib/dashboard/dates";

/** Color tokens a habit can use (stored as text, checked in the DB). */
export const HABIT_COLORS = ["brand", "violet", "success", "warning", "info", "danger"] as const;
export type HabitColor = (typeof HABIT_COLORS)[number];
export const isHabitColor = (v: string): v is HabitColor => (HABIT_COLORS as readonly string[]).includes(v);

/** Emoji choices in the habit dialog (Notion-style). */
export const HABIT_ICONS = ["✅", "📖", "🏃", "💧", "🧘", "💪", "🌙", "📝", "🎯", "🍎", "📵", "🕌"] as const;

export type Habit = {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Days it is due: 0 = Sunday … 6 = Saturday. */
  days: number[];
  minutes: number | null;
  /** First day it counts (Riyadh date of `created_at`): earlier days are never "missed". */
  since: string;
};

export type HabitLog = { habit_id: string; day: string };

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

export function isDue(habit: Pick<Habit, "days" | "since">, day: string): boolean {
  return day >= habit.since && habit.days.includes(weekday(day));
}

/** The 7 days (Sunday → Saturday) of the week `offset` weeks from the one containing `today`. */
export function weekDays(today: string, offset = 0): string[] {
  const start = addDays(weekRange(today).start, offset * 7);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Done days per habit. */
export function logsByHabit(logs: HabitLog[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const l of logs) {
    let set = map.get(l.habit_id);
    if (!set) map.set(l.habit_id, (set = new Set()));
    set.add(l.day);
  }
  return map;
}

/**
 * 🔥 Consecutive due days done, counting back from today. Today still open doesn't break it
 * (the day isn't over); days the habit isn't due are skipped.
 */
export function streak(habit: Pick<Habit, "days" | "since">, done: Set<string>, today: string): number {
  let day = isDue(habit, today) && !done.has(today) ? addDays(today, -1) : today;
  let count = 0;
  for (let i = 0; i < 3660 && day >= habit.since; i++, day = addDays(day, -1)) {
    if (!isDue(habit, day)) continue;
    if (!done.has(day)) break;
    count += 1;
  }
  return count;
}

export type Rate = { done: number; due: number; percent: number };

const rate = (done: number, due: number): Rate => ({ done, due, percent: due ? Math.round((done / due) * 100) : 0 });

/** Weekly commitment: due days done / due days so far (up to today; a past week counts whole). */
export function weekRate(habit: Pick<Habit, "days" | "since">, done: Set<string>, days: string[], today: string): Rate {
  const due = days.filter((d) => d <= today && isDue(habit, d));
  return rate(due.filter((d) => done.has(d)).length, due.length);
}

/** Same, over all habits. */
export function overallWeekRate(habits: Habit[], logs: HabitLog[], days: string[], today: string): Rate {
  const byHabit = logsByHabit(logs);
  let done = 0;
  let due = 0;
  for (const h of habits) {
    const r = weekRate(h, byHabit.get(h.id) ?? new Set(), days, today);
    done += r.done;
    due += r.due;
  }
  return rate(done, due);
}

/** Habits due today: how many, how many done. */
export function todayHabits(habits: Habit[], logs: HabitLog[], today: string) {
  const byHabit = logsByHabit(logs);
  const due = habits.filter((h) => isDue(h, today));
  return { due: due.length, done: due.filter((h) => byHabit.get(h.id)?.has(today)).length };
}

/**
 * Minutes of today's habits still to do (only habits with a duration). They join the hours of
 * «مهام اليوم» so a crowded day shows up.
 */
export function habitMinutesToday(habits: Habit[], logs: HabitLog[], today: string): number {
  const byHabit = logsByHabit(logs);
  return habits
    .filter((h) => h.minutes && isDue(h, today) && !byHabit.get(h.id)?.has(today))
    .reduce((sum, h) => sum + (h.minutes ?? 0), 0);
}

/** Minutes → hours for the day's load, rounded to the nearest half hour. */
export const minutesToHours = (minutes: number) => Math.round((minutes / 60) * 2) / 2;
