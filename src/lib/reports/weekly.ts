import { doneBetween, taskStatusGroups } from "@/lib/dashboard/status";
import { addDays, weekRange } from "@/lib/dashboard/dates";
import type { DashboardTask, ScoredTask } from "@/lib/dashboard/types";
import { withPriority, type DependencyRow } from "@/lib/priority/score";

/** How many task titles each list keeps (the page and the AI prompt). */
export const REPORT_LIST_LIMIT = 5;

/** «هذا الأسبوع / الأسبوع الماضي» (?week=last). */
export const REPORT_WEEKS = ["this", "last"] as const;
export type ReportWeek = (typeof REPORT_WEEKS)[number];

export function parseReportWeek(value: unknown): ReportWeek {
  return value === "last" ? "last" : "this";
}

export type WeeklyReport = {
  week: ReportWeek;
  /** Sunday → Saturday of the chosen week. */
  start: string;
  end: string;
  /** Finished in the chosen week, most recent first. */
  done: ScoredTask[];
  /** Open and past due *now*, highest priority first (same for both weeks). */
  overdue: ScoredTask[];
  /** Open at the critical level *now*, highest priority first (same for both weeks). */
  critical: ScoredTask[];
  /** Tasks due in the chosen week (any status) and how many of them are done. */
  dueThisWeek: { total: number; done: number; percent: number | null };
  openCount: number;
};

/**
 * «التقرير الأسبوعي»: the week in numbers, from real data only. Pure: same input → same report.
 * `week = "last"` moves the done list and the completion to the previous Sunday → Saturday;
 * overdue and critical always describe now. The same numbers feed the page and the Claude summary.
 */
export function weeklyReport(
  tasks: DashboardTask[],
  deps: DependencyRow[],
  today: string,
  week: ReportWeek = "this",
): WeeklyReport {
  const { start, end } = weekRange(week === "last" ? addDays(today, -7) : today);
  const groups = taskStatusGroups(tasks, deps, today);
  const due = tasks.filter((t) => t.due_date !== null && t.due_date >= start && t.due_date <= end);
  const dueDone = due.filter((t) => t.status === "done").length;

  return {
    week,
    start,
    end,
    done: week === "this" ? groups.done : doneBetween(withPriority(tasks, deps, today), start, end),
    overdue: groups.overdue,
    critical: groups.critical,
    dueThisWeek: {
      total: due.length,
      done: dueDone,
      percent: due.length ? Math.round((dueDone / due.length) * 100) : null,
    },
    openCount: tasks.filter((t) => t.status !== "done").length,
  };
}
