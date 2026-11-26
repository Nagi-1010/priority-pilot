import { byPriority, urgencyOf, withPriority, type DependencyRow } from "@/lib/priority/score";
import { addDays, daysBetween, weekRange } from "./dates";
import type { DashboardProject, DashboardTask, ScoredTask } from "./types";

/** Impact at or above this counts as "high impact" in the matrix. */
export const HIGH_IMPACT_MIN = 4;
/** Effort at or below this counts as "low effort" in the matrix. */
export const LOW_EFFORT_MAX = 2;
/** How many tasks "مهام اليوم" shows. */
export const TODAY_LIMIT = 5;

/** Impact × effort quadrants. */
export type Quadrant = "quick" | "major" | "fill" | "thankless";

export type ProjectProgress = {
  project: DashboardProject;
  total: number;
  done: number;
  percent: number;
  daysLeft: number | null;
};

export type DashboardMetrics = {
  totalCount: number;
  openCount: number;
  dueTodayCount: number;
  overdueCount: number;
  criticalCount: number;
  week: { done: number; total: number; percent: number | null };
  /** Highest-scoring open task that isn't waiting on another one. */
  topTask: ScoredTask | undefined;
  /** Top unblocked open tasks by score. */
  todayList: ScoredTask[];
  overdue: ScoredTask[];
  matrix: Record<Quadrant, ScoredTask[]>;
  upcoming: { date: string; tasks: ScoredTask[] }[];
  projects: ProjectProgress[];
};

export function quadrantOf(task: Pick<DashboardTask, "impact" | "effort">): Quadrant {
  const high = task.impact >= HIGH_IMPACT_MIN;
  const easy = task.effort <= LOW_EFFORT_MAX;
  if (high) return easy ? "quick" : "major";
  return easy ? "fill" : "thankless";
}

export function computeMetrics(
  tasks: DashboardTask[],
  projects: DashboardProject[],
  dependencies: DependencyRow[],
  today: string,
): DashboardMetrics {
  const open = withPriority(tasks, dependencies, today)
    .filter((t) => t.status !== "done")
    .sort(byPriority);
  const ready = open.filter((t) => !t.blocked);

  const overdue = open.filter((t) => t.due_date !== null && t.due_date < today);

  const { start, end } = weekRange(today);
  const thisWeek = tasks.filter((t) => t.due_date !== null && t.due_date >= start && t.due_date <= end);
  const weekDone = thisWeek.filter((t) => t.status === "done").length;

  const matrix: Record<Quadrant, ScoredTask[]> = { quick: [], major: [], fill: [], thankless: [] };
  for (const t of open) matrix[quadrantOf(t)].push(t);

  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i);
    return { date, tasks: open.filter((t) => t.due_date === date) };
  });

  const projectProgress = projects
    .map((project): ProjectProgress => {
      const own = tasks.filter((t) => t.project_id === project.id);
      const done = own.filter((t) => t.status === "done").length;
      return {
        project,
        total: own.length,
        done,
        percent: own.length ? Math.round((done / own.length) * 100) : 0,
        daysLeft: project.delivery_date ? daysBetween(today, project.delivery_date) : null,
      };
    })
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity));

  return {
    totalCount: tasks.length,
    openCount: open.length,
    dueTodayCount: open.filter((t) => t.due_date === today).length,
    overdueCount: overdue.length,
    criticalCount: open.filter((t) => t.priority.level === "حرجة").length,
    week: {
      done: weekDone,
      total: thisWeek.length,
      percent: thisWeek.length ? Math.round((weekDone / thisWeek.length) * 100) : null,
    },
    topTask: ready[0],
    todayList: ready.slice(0, TODAY_LIMIT),
    overdue,
    matrix,
    upcoming,
    projects: projectProgress,
  };
}

/** One-line focus message for the greeting, based on real numbers only. */
export function focusMessage(m: DashboardMetrics): string {
  if (m.totalCount === 0) return "ابدأ بإضافة مشروعك الأول ومهامه، وسنرتّبها لك حسب الأثر والموعد النهائي.";
  if (m.overdueCount > 0) return `لديك مهام متأخرة (${m.overdueCount}) — ابدأ بها قبل أي شيء آخر.`;
  if (m.dueTodayCount > 0) return `مهام مستحقة اليوم: ${m.dueTodayCount}. ركّز على الأعلى أولوية أولًا.`;
  if (m.openCount === 0) return "أنجزت كل مهامك المفتوحة — عمل رائع!";
  return "لا مهام عاجلة اليوم — وقت مناسب للتقدّم في المهام المهمة غير العاجلة.";
}

/** Impact × urgency quadrants (الأولويات page). Urgent = overdue or due within 7 days. */
export type UrgencyQuadrant = "do" | "plan" | "squeeze" | "later";

export function urgencyMatrix(open: ScoredTask[], today: string): Record<UrgencyQuadrant, ScoredTask[]> {
  const matrix: Record<UrgencyQuadrant, ScoredTask[]> = { do: [], plan: [], squeeze: [], later: [] };
  for (const t of open) {
    const high = t.impact >= HIGH_IMPACT_MIN;
    const u = urgencyOf(t.due_date, today);
    const urgent = u === "overdue" || u === "today" || u === "week";
    matrix[high ? (urgent ? "do" : "plan") : urgent ? "squeeze" : "later"].push(t);
  }
  return matrix;
}
