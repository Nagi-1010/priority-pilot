import { daysBetween, relativeDueLabel } from "@/lib/dashboard/dates";

/**
 * Priority score (0–100) for one task. Pure: no I/O, same input → same output.
 * The positive weights add up to 100; the dependency penalty is subtracted.
 */
export const IMPACT_WEIGHT = 40; // impact 1 → 0, impact 5 → 40
export const EFFORT_WEIGHT = 15; // effort 5 → 0, effort 1 → 15 (less effort = sooner win)
export const URGENCY_POINTS = {
  overdue: 30,
  today: 26,
  week: 18, // due in the next 1–7 days
  later: 8,
  none: 0, // no due date
} as const;
export const BLOCKS_OTHERS_BONUS = 15;
export const OPEN_DEPENDENCY_PENALTY = 25;

/** Lower bounds (inclusive) for each level. */
export const LEVEL_THRESHOLDS = { critical: 70, high: 50, medium: 30 } as const;

export type PriorityLevel = "حرجة" | "عالية" | "متوسطة" | "منخفضة";
export type Urgency = keyof typeof URGENCY_POINTS;

/** Points each factor contributed (before clamping to 0–100). Sent to Claude for "لماذا أولًا؟". */
export type ScoreBreakdown = {
  impact: number;
  urgency: number;
  urgencyKind: Urgency;
  blocksOthers: number;
  effort: number;
  dependencyPenalty: number;
};

export type PriorityResult = { score: number; level: PriorityLevel; reasons: string[]; breakdown: ScoreBreakdown };

export type ScoreInput = {
  impact: number;
  effort: number;
  due_date: string | null;
  blocks_others: boolean;
};

export function urgencyOf(due: string | null, today: string): Urgency {
  if (!due) return "none";
  const diff = daysBetween(today, due);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 7) return "week";
  return "later";
}

export function levelOf(score: number): PriorityLevel {
  if (score >= LEVEL_THRESHOLDS.critical) return "حرجة";
  if (score >= LEVEL_THRESHOLDS.high) return "عالية";
  if (score >= LEVEL_THRESHOLDS.medium) return "متوسطة";
  return "منخفضة";
}

function urgencyReason(urgency: Urgency, due: string | null, today: string): string | null {
  if (!due) return null;
  if (urgency === "overdue") return relativeDueLabel(due, today); // "متأخرة يومين"
  if (urgency === "today") return "مستحقة اليوم";
  if (urgency === "week") return `مستحقة ${relativeDueLabel(due, today)}`; // "مستحقة غدًا"
  return null;
}

const clamp15 =(n: number) => Math.min(5, Math.max(1, Math.round(n)));

/**
 * `openDependencies` = how many tasks this one depends on that are not done yet.
 * Reasons are short Arabic phrases, strongest factor first (Step 4 builds on them).
 */
export function scoreTask(task: ScoreInput, today: string, openDependencies = 0): PriorityResult {
  const impact = clamp15(task.impact);
  const effort = clamp15(task.effort);
  const urgency = urgencyOf(task.due_date, today);

  const parts: { points: number; reason: string | null }[] = [
    {
      points: ((impact - 1) / 4) * IMPACT_WEIGHT,
      reason: impact >= 5 ? "أثر حرج على المشروع (5/5)" : impact === 4 ? "أثر عالٍ على المشروع (4/5)" : null,
    },
    {
      points: URGENCY_POINTS[urgency],
      reason: urgencyReason(urgency, task.due_date, today),
    },
    {
      points: task.blocks_others ? BLOCKS_OTHERS_BONUS : 0,
      reason: task.blocks_others ? "تعطّل مهام أخرى حتى تُنجز" : null,
    },
    {
      points: ((5 - effort) / 4) * EFFORT_WEIGHT,
      reason: effort <= 2 ? "جهد قليل — إنجاز سريع" : null,
    },
  ];

  let score = parts.reduce((sum, p) => sum + p.points, 0);
  const reasons = parts
    .filter((p) => p.reason)
    .sort((a, b) => b.points - a.points)
    .map((p) => p.reason!);

  if (openDependencies > 0) {
    score -= OPEN_DEPENDENCY_PENALTY;
    reasons.push(
      openDependencies === 1 ? "تنتظر مهمة أخرى لم تُنجز بعد" : `تنتظر ${openDependencies} مهام لم تُنجز بعد`,
    );
  }
  if (urgency === "none") reasons.push("بلا موعد نهائي");
  if (effort >= 5) reasons.push("تحتاج جهدًا كبيرًا");

  const round1 = (n: number) => Math.round(n * 10) / 10;
  const breakdown: ScoreBreakdown = {
    impact: round1(parts[0].points),
    urgency: parts[1].points,
    urgencyKind: urgency,
    blocksOthers: parts[2].points,
    effort: round1(parts[3].points),
    dependencyPenalty: openDependencies > 0 ? -OPEN_DEPENDENCY_PENALTY : 0,
  };

  score = Math.round(Math.min(100, Math.max(0, score)));
  return { score, level: levelOf(score), reasons, breakdown };
}

export type DependencyRow = { task_id: string; depends_on_task_id: string };

/** Count of not-done prerequisites per task id. `statusById` must cover all of the user's tasks. */
export function openDependencyCounts(
  deps: DependencyRow[],
  statusById: Map<string, string>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const d of deps) {
    const status = statusById.get(d.depends_on_task_id);
    if (status !== undefined && status !== "done") counts.set(d.task_id, (counts.get(d.task_id) ?? 0) + 1);
  }
  return counts;
}

/**
 * Scores a list of tasks. `statusById` defaults to the list itself; pass the full
 * id → status map when `tasks` is filtered, so prerequisites outside the list still count.
 */
export function withPriority<T extends ScoreInput & { id: string; status: string }>(
  tasks: T[],
  deps: DependencyRow[],
  today: string,
  statusById: Map<string, string> = new Map(tasks.map((t) => [t.id, t.status])),
): (T & { priority: PriorityResult; blocked: boolean })[] {
  const open = openDependencyCounts(deps, statusById);
  return tasks.map((t) => {
    const waiting = open.get(t.id) ?? 0;
    return { ...t, priority: scoreTask(t, today, waiting), blocked: waiting > 0 };
  });
}

/** Highest score first; ties → earlier due date, then higher impact. */
export function byPriority<T extends { priority: PriorityResult; due_date: string | null; impact: number }>(
  a: T,
  b: T,
) {
  if (a.priority.score !== b.priority.score) return b.priority.score - a.priority.score;
  if (a.due_date !== b.due_date) {
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return a.due_date < b.due_date ? -1 : 1;
  }
  return b.impact - a.impact;
}
