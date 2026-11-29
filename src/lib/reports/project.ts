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
