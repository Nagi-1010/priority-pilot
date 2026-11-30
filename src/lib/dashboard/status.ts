import { byPriority, withPriority, type DependencyRow } from "@/lib/priority/score";
import { todayISO, weekRange } from "./dates";
import type { DashboardTask, ScoredTask } from "./types";

/**
 * «حالة المهام»: the dashboard card (counts only) and /dashboard/status (one tab per status).
 * Pure: same tasks + today → same lists.
 */
export const TASK_STATUS_TABS = ["overdue", "today", "critical", "done"] as const;
export type TaskStatusTab = (typeof TASK_STATUS_TABS)[number];

export function isTaskStatusTab(value: unknown): value is TaskStatusTab {
  return typeof value === "string" && (TASK_STATUS_TABS as readonly string[]).includes(value);
}

/**
 * overdue  = open, due before today
 * today    = open, due today
 * critical = open, priority level "critical"
 * done     = done this week (Sunday → Saturday), by when it was last updated, in Asia/Riyadh
 * Open lists are by priority; done is most recent first.
 */
export function taskStatusGroups(
  tasks: DashboardTask[],
  deps: DependencyRow[],
  today: string,
): Record<TaskStatusTab, ScoredTask[]> {
  const scored = withPriority(tasks, deps, today);
  const open = scored.filter((t) => t.status !== "done").sort(byPriority);
  const { start, end } = weekRange(today);

  return {
    overdue: open.filter((t) => t.due_date !== null && t.due_date < today),
    today: open.filter((t) => t.due_date === today),
    critical: open.filter((t) => t.priority.level === "critical"),
    done: doneBetween(scored, start, end),
  };
}

/** Done tasks whose last update (Asia/Riyadh day) falls in start…end, most recent first. */
export function doneBetween(scored: ScoredTask[], start: string, end: string): ScoredTask[] {
  const doneDay = (t: DashboardTask) => todayISO(new Date(t.updated_at));
  return scored
    .filter((t) => t.status === "done" && doneDay(t) >= start && doneDay(t) <= end)
    .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}
