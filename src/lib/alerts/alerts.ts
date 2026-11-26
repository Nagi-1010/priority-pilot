import { daysBetween, formatShortDate, relativeDueLabel } from "@/lib/dashboard/dates";
import { detectConflicts, SEVERITY_ORDER, type Conflict, type ConflictTask, type Severity } from "@/lib/priority/conflicts";
import type { DependencyRow } from "@/lib/priority/score";

/**
 * Rule-based alerts (no AI). Pure: same tasks + dependencies + today → same alerts, same order.
 * Each alert has a stable key "type:task_id:date". A dismissed key hides the alert until the
 * date in it changes (e.g. the task is rescheduled), which makes a new key.
 */

export const ALERT_TYPES = ["overdue", "due_today", "due_soon", "blocked_by_overdue", "conflict"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];
export type AlertSeverity = Severity;

/** "Within 48 hours" on day-granular due dates = due tomorrow or the day after. */
export const SOON_DAYS = 2;

export const ALERT_LABELS: Record<AlertType, string> = {
  overdue: "مهمة متأخرة",
  due_today: "مستحقة اليوم",
  due_soon: "مستحقة خلال 48 ساعة",
  blocked_by_overdue: "محجوبة بمهمة متأخرة",
  conflict: "تعارض عالي الخطورة",
};

export const SEVERITY_LABELS: Record<AlertSeverity, string> = { high: "عالية", medium: "متوسطة", low: "منخفضة" };

export type AlertTask = ConflictTask;

export type TaskAlert = {
  key: string;
  type: AlertType;
  severity: AlertSeverity;
  message_ar: string;
  /** The task the alert is about (for a conflict: the first task it names). */
  task_id: string;
  task_title: string;
  href: string;
  /** The date the alert is about (the task's due date, or the blocker's for blocked tasks). */
  date: string | null;
};

const TYPE_ORDER: Record<AlertType, number> = Object.fromEntries(ALERT_TYPES.map((t, i) => [t, i])) as Record<
  AlertType,
  number
>;

/** Same link convention as the rest of the app: "كل المهام" searched by title. */
export function taskHref(title: string) {
  return `/dashboard/tasks?q=${encodeURIComponent(title)}`;
}

export function alertKey(type: string, taskId: string, date: string | null) {
  return `${type}:${taskId}:${date ?? "none"}`;
}

const quote = (title: string) => `«${title}»`;

/** The dates a conflict is about, so its key changes when they do. */
function conflictDate(c: Conflict): string | null {
  if (c.type === "dependency_order") return `${c.facts.task_due}~${c.facts.prerequisite_due}`;
  if (c.type === "overloaded_day") return `${c.facts.day}#${c.task_ids.length}`;
  return null;
}

export function computeAlerts(tasks: AlertTask[], deps: DependencyRow[], today: string): TaskAlert[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const open = tasks.filter((t) => t.status !== "done");
  const isOverdue = (t: AlertTask) => t.status !== "done" && t.due_date !== null && t.due_date < today;
  const alerts: TaskAlert[] = [];

  const push = (type: AlertType, severity: AlertSeverity, task: AlertTask, date: string | null, message_ar: string) =>
    alerts.push({
      key: alertKey(type, task.id, date),
      type,
      severity,
      message_ar,
      task_id: task.id,
      task_title: task.title,
      href: taskHref(task.title),
      date,
    });

  for (const t of open) {
    if (!t.due_date) continue;
    const diff = daysBetween(today, t.due_date);
    if (diff < 0) {
      push("overdue", "high", t, t.due_date, `${quote(t.title)} ${relativeDueLabel(t.due_date, today)} — كان موعدها ${formatShortDate(t.due_date)}.`);
    } else if (diff === 0) {
      push("due_today", "medium", t, t.due_date, `${quote(t.title)} مستحقة اليوم (${formatShortDate(t.due_date)}).`);
    } else if (diff <= SOON_DAYS) {
      push("due_soon", "low", t, t.due_date, `${quote(t.title)} مستحقة ${relativeDueLabel(t.due_date, today)} (${formatShortDate(t.due_date)}).`);
    }
  }

  // Open tasks waiting on an overdue prerequisite: one alert per waiting task.
  const overdueBlockers = new Map<string, AlertTask[]>();
  for (const d of deps) {
    const task = byId.get(d.task_id);
    const pre = byId.get(d.depends_on_task_id);
    if (!task || !pre || task.status === "done" || !isOverdue(pre)) continue;
    overdueBlockers.set(task.id, [...(overdueBlockers.get(task.id) ?? []), pre]);
  }
  for (const t of open) {
    const blockers = overdueBlockers.get(t.id);
    if (!blockers) continue;
    blockers.sort((a, b) => (a.due_date! < b.due_date! ? -1 : a.due_date! > b.due_date! ? 1 : a.id < b.id ? -1 : 1));
    const first = blockers[0];
    const more = blockers.length > 1 ? ` و${blockers.length - 1 === 1 ? "مهمة أخرى" : `${blockers.length - 1} مهام أخرى`}` : "";
    push(
      "blocked_by_overdue",
      "medium",
      t,
      first.due_date,
      `${quote(t.title)} لا يمكن أن تبدأ: تنتظر ${quote(first.title)} (${relativeDueLabel(first.due_date!, today)})${more}.`,
    );
  }

  // High-severity conflicts. "overdue_blocker" is left out: the overdue + blocked alerts above cover it.
  for (const c of detectConflicts(tasks, deps, today)) {
    if (c.severity !== "high" || c.type === "overdue_blocker") continue;
    const anchorId = [...c.task_ids].sort()[0];
    const anchor = byId.get(c.task_ids[0])!;
    alerts.push({
      key: alertKey(`conflict.${c.type}`, anchorId, conflictDate(c)),
      type: "conflict",
      severity: "high",
      message_ar: c.message_ar,
      task_id: anchor.id,
      task_title: anchor.title,
      href: taskHref(anchor.title),
      date: conflictDate(c),
    });
  }

  return alerts.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      TYPE_ORDER[a.type] - TYPE_ORDER[b.type] ||
      (a.date ?? "").localeCompare(b.date ?? "") ||
      (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
  );
}

/** Alerts the user hasn't marked «تمت المراجعة». */
export function visibleAlerts(alerts: TaskAlert[], dismissed: Iterable<string>): TaskAlert[] {
  const hidden = new Set(dismissed);
  return alerts.filter((a) => !hidden.has(a.key));
}

/** What the bell counts: high + medium. */
export function attentionCount(alerts: TaskAlert[]): number {
  return alerts.filter((a) => a.severity !== "low").length;
}

export function groupBySeverity(alerts: TaskAlert[]): { severity: AlertSeverity; alerts: TaskAlert[] }[] {
  return (["high", "medium", "low"] as const)
    .map((severity) => ({ severity, alerts: alerts.filter((a) => a.severity === severity) }))
    .filter((g) => g.alerts.length > 0);
}

/** "تنبيه واحد"، "تنبيهان"، "3 تنبيهات"، "12 تنبيهًا". */
export function alertsCountLabel(n: number): string {
  if (n === 1) return "تنبيه واحد";
  if (n === 2) return "تنبيهان";
  if (n >= 3 && n <= 10) return `${n} تنبيهات`;
  return `${n} تنبيهًا`;
}

/** "مهمة متأخرة واحدة"، "مهمتان متأخرتان"، "3 مهام متأخرة"، "12 مهمة متأخرة". */
export function overdueCountLabel(n: number): string {
  if (n === 1) return "مهمة متأخرة واحدة";
  if (n === 2) return "مهمتان متأخرتان";
  if (n >= 3 && n <= 10) return `${n} مهام متأخرة`;
  return `${n} مهمة متأخرة`;
}
