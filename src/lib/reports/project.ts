import { daysBetween } from "@/lib/dashboard/dates";
import type { DashboardTask, ScoredTask } from "@/lib/dashboard/types";
import { byPriority, withPriority, type DependencyRow } from "@/lib/priority/score";

/** Numbers and lists for one project's report (PDF). Pure. */
export function projectReport(
  projectId: string,
  deliveryDate: string | null,
  allTasks: DashboardTask[],
  deps: DependencyRow[],
  today: string,
) {
  // Score over all tasks: dependencies may cross projects.
  const scored = withPriority(allTasks, deps, today).filter((t) => t.project_id === projectId) as ScoredTask[];
  const open = scored.filter((t) => t.status !== "done").sort(byPriority);
  const done = scored
    .filter((t) => t.status === "done")
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const total = scored.length;
  return {
    open,
    done,
    total,
    percent: total ? Math.round((done.length / total) * 100) : 0,
    overdue: open.filter((t) => t.due_date !== null && t.due_date < today).length,
    critical: open.filter((t) => t.priority.level === "critical").length,
    blocked: open.filter((t) => t.blocked).length,
    daysLeft: deliveryDate ? daysBetween(today, deliveryDate) : null,
  };
}

export type ProjectReport = ReturnType<typeof projectReport>;

/** The numbers saved with Claude's text (`project_reports.stats`): computed here, never by Claude. */
export type ProjectStats = {
  total: number;
  done: number;
  percent: number;
  overdue: number;
  critical: number;
  blocked: number;
  conflicts: number;
  daysLeft: number | null;
};

export function projectStats(r: ProjectReport, conflicts: number): ProjectStats {
  return {
    total: r.total,
    done: r.done.length,
    percent: r.percent,
    overdue: r.overdue,
    critical: r.critical,
    blocked: r.blocked,
    conflicts,
    daysLeft: r.daysLeft,
  };
}

/** Complete = has tasks and all of them are done (the «جهّز تقرير المشروع» button stands out). */
export const isComplete = (r: Pick<ProjectReport, "total" | "percent">) => r.total > 0 && r.percent === 100;
