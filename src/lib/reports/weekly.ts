import { taskStatusGroups } from "@/lib/dashboard/status";
import { weekRange } from "@/lib/dashboard/dates";
import type { DashboardTask, ScoredTask } from "@/lib/dashboard/types";
import type { DependencyRow } from "@/lib/priority/score";

/** How many task titles each list keeps (the page and the AI prompt). */
export const REPORT_LIST_LIMIT = 5;

export type WeeklyReport = {
  /** Sunday → Saturday containing `today`. */
  start: string;
  end: string;
  /** Finished this week, most recent first. */
  done: ScoredTask[];
  /** Open and past due, highest priority first. */
  overdue: ScoredTask[];
  /** Open at the critical level, highest priority first. */
  critical: ScoredTask[];
  /** Tasks due this week (any status) and how many of them are done. */
  dueThisWeek: { total: number; done: number; percent: number | null };
  openCount: number;
};

/**
 * «التقرير الأسبوعي»: the week in numbers, from real data only. Pure: same input → same report.
 * The same numbers feed the page and the (optional) Claude summary.
 */
export function weeklyReport(tasks: DashboardTask[], deps: DependencyRow[], today: string): WeeklyReport {
  const { start, end } = weekRange(today);
  const groups = taskStatusGroups(tasks, deps, today);
  const dueThisWeek = tasks.filter((t) => t.due_date !== null && t.due_date >= start && t.due_date <= end);
  const dueDone = dueThisWeek.filter((t) => t.status === "done").length;

  return {
    start,
    end,
    done: groups.done,
    overdue: groups.overdue,
    critical: groups.critical,
    dueThisWeek: {
      total: dueThisWeek.length,
      done: dueDone,
      percent: dueThisWeek.length ? Math.round((dueDone / dueThisWeek.length) * 100) : null,
    },
    openCount: tasks.filter((t) => t.status !== "done").length,
  };
}
