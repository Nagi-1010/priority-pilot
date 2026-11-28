import { DAY_CAPACITY_HOURS, effortHours } from "@/lib/priority/conflicts";
import { byPriority, type DependencyRow } from "@/lib/priority/score";
import { addDays, todayISO } from "./dates";
import type { DashboardTask, ScoredTask } from "./types";

/** Why a task is in today's plan. */
export type PlanReason = "overdue" | "today" | "next";

export type PlanItem = { task: ScoredTask; reason: PlanReason; hours: number };

/** A blocked task due soon, with the open prerequisites it waits on. */
export type WaitingItem = { task: ScoredTask; waitsOn: { id: string; title: string }[] };

export type TodayPlan = {
  items: PlanItem[];
  /** Estimated hours of the whole plan (effort 1–5 ≈ 1/2/4/6/8 h). */
  hours: number;
  capacity: number;
  /** Blocked tasks due by the day after tomorrow (they can't start yet). */
  waiting: WaitingItem[];
  /** Tasks marked done today (Asia/Riyadh), by `updated_at`. */
  doneToday: number;
};

/** At most this many "next by score" tasks are added after the must-do ones. */
export const NEXT_LIMIT = 5;

/**
 * Today's plan, rule-based: every unblocked overdue task, then every unblocked task due today,
 * then the highest-scored ready tasks while they fit in the day's capacity (6 h).
 * Pure: `open` = scored, not-done tasks; `all` = every task (for titles and done-today).
 */
export function planToday(
  open: ScoredTask[],
  all: Pick<DashboardTask, "id" | "title" | "status" | "updated_at">[],
  dependencies: DependencyRow[],
  today: string,
): TodayPlan {
  const ready = open.filter((t) => !t.blocked).sort(byPriority);
  const items: PlanItem[] = [];
  const add = (task: ScoredTask, reason: PlanReason) => items.push({ task, reason, hours: effortHours(task.effort) });

  for (const t of ready) if (t.due_date !== null && t.due_date < today) add(t, "overdue");
  for (const t of ready) if (t.due_date === today) add(t, "today");

  let hours = items.reduce((sum, i) => sum + i.hours, 0);
  let next = 0;
  for (const t of ready) {
    if (next >= NEXT_LIMIT || hours >= DAY_CAPACITY_HOURS) break;
    if (t.due_date !== null && t.due_date <= today) continue; // already in
    const h = effortHours(t.effort);
    if (hours + h > DAY_CAPACITY_HOURS) continue; // try a smaller one
    add(t, "next");
    hours += h;
    next += 1;
  }

  const byId = new Map(all.map((t) => [t.id, t]));
  const soon = addDays(today, 2);
  const waiting = open
    .filter((t) => t.blocked && t.due_date !== null && t.due_date <= soon)
    .sort(byPriority)
    .map((task) => ({
      task,
      waitsOn: dependencies
        .filter((d) => d.task_id === task.id)
        .map((d) => byId.get(d.depends_on_task_id))
        .filter((d): d is NonNullable<typeof d> => d !== undefined && d.status !== "done")
        .map((d) => ({ id: d.id, title: d.title })),
    }));

  const doneToday = all.filter((t) => t.status === "done" && todayISO(new Date(t.updated_at)) === today).length;

  return { items, hours, capacity: DAY_CAPACITY_HOURS, waiting, doneToday };
}
