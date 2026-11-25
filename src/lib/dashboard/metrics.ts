import { addDays, daysBetween, weekRange } from "./dates";
import type { DashboardProject, DashboardTask } from "./types";

/** Due within this many days (or overdue) counts as "urgent" in the matrix. */
export const URGENT_WITHIN_DAYS = 3;
/** Impact at or above this counts as "important". */
export const IMPORTANT_MIN_IMPACT = 4;

export type Quadrant = "do" | "plan" | "expedite" | "later";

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
  todayList: DashboardTask[];
  overdue: DashboardTask[];
  matrix: Record<Quadrant, DashboardTask[]>;
  upcoming: { date: string; tasks: DashboardTask[] }[];
  projects: ProjectProgress[];
};

const isOpen = (t: DashboardTask) => t.status !== "done";

/** Earlier due date first, then higher impact. Tasks without a date go last. */
export function byDueThenImpact(a: DashboardTask, b: DashboardTask) {
  if (a.due_date !== b.due_date) {
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return a.due_date < b.due_date ? -1 : 1;
  }
  return b.impact - a.impact;
}

export function quadrantOf(task: DashboardTask, today: string): Quadrant {
  const important = task.impact >= IMPORTANT_MIN_IMPACT;
  const urgent = task.due_date !== null && daysBetween(today, task.due_date) <= URGENT_WITHIN_DAYS;
  if (urgent && important) return "do";
  if (important) return "plan";
  if (urgent) return "expedite";
  return "later";
}

export function computeMetrics(
  tasks: DashboardTask[],
  projects: DashboardProject[],
  today: string,
): DashboardMetrics {
  const open = tasks.filter(isOpen).sort(byDueThenImpact);

  const overdue = open.filter((t) => t.due_date !== null && t.due_date < today);
  const todayList = open.filter((t) => t.due_date !== null && t.due_date <= today);

  const { start, end } = weekRange(today);
  const thisWeek = tasks.filter((t) => t.due_date !== null && t.due_date >= start && t.due_date <= end);
  const weekDone = thisWeek.filter((t) => t.status === "done").length;

  const matrix: Record<Quadrant, DashboardTask[]> = { do: [], plan: [], expedite: [], later: [] };
  for (const t of open) matrix[quadrantOf(t, today)].push(t);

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
    criticalCount: open.filter((t) => t.impact >= 5).length,
    week: {
      done: weekDone,
      total: thisWeek.length,
      percent: thisWeek.length ? Math.round((weekDone / thisWeek.length) * 100) : null,
    },
    todayList,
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
  if (m.dueTodayCount > 0) return `مهام مستحقة اليوم: ${m.dueTodayCount}. ركّز على الأعلى أثرًا أولًا.`;
  if (m.openCount === 0) return "أنجزت كل مهامك المفتوحة — عمل رائع!";
  return "لا مهام عاجلة اليوم — وقت مناسب للتقدّم في المهام المهمة غير العاجلة.";
}
