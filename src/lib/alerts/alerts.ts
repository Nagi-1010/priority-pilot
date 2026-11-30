import { msg, type Msg } from "@/i18n/translate";
import { daysBetween, relativeDueLabel, todayISO } from "@/lib/dashboard/dates";
import { dueReminders, reminderKey, type RemindableTodo } from "@/lib/todos/reminders";
import { detectConflicts, SEVERITY_ORDER, type Conflict, type ConflictTask, type Severity } from "@/lib/priority/conflicts";
import type { DependencyRow } from "@/lib/priority/score";
import { inviteLinkPath, projectHref } from "@/lib/sharing/roles";

/**
 * Rule-based alerts (no AI). Pure: same tasks + dependencies + today → same alerts, same order.
 * Each alert has a stable key "type:task_id:date". A dismissed key hides the alert until the
 * date in it changes (e.g. the task is rescheduled), which makes a new key.
 */

export const ALERT_TYPES = ["invite", "reminder", "message", "overdue", "due_today", "due_soon", "blocked_by_overdue", "conflict"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];
export type AlertSeverity = Severity;

/** "Within 48 hours" on day-granular due dates = due tomorrow or the day after. */
export const SOON_DAYS = 2;


export type AlertTask = ConflictTask;

export type TaskAlert = {
  key: string;
  type: AlertType;
  severity: AlertSeverity;
  message: Msg;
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

/** Same link convention as the rest of the app: «كل المهام» searched by title. */
export function taskHref(title: string) {
  return `/dashboard/tasks?q=${encodeURIComponent(title)}`;
}

export function alertKey(type: string, taskId: string, date: string | null) {
  return `${type}:${taskId}:${date ?? "none"}`;
}

const short = (date: string) => ({ date, format: "short" as const });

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

  const push = (type: AlertType, severity: AlertSeverity, task: AlertTask, date: string | null, message: Msg) =>
    alerts.push({
      key: alertKey(type, task.id, date),
      type,
      severity,
      message,
      task_id: task.id,
      task_title: task.title,
      href: taskHref(task.title),
      date,
    });

  for (const t of open) {
    if (!t.due_date) continue;
    const diff = daysBetween(today, t.due_date);
    if (diff < 0) {
      const when = relativeDueLabel(t.due_date, today);
      push("overdue", "high", t, t.due_date, msg("alerts.messages.overdue", { task: t.title, when, date: short(t.due_date) }));
    } else if (diff === 0) {
      push("due_today", "medium", t, t.due_date, msg("alerts.messages.dueToday", { task: t.title, date: short(t.due_date) }));
    } else if (diff <= SOON_DAYS) {
      const when = relativeDueLabel(t.due_date, today);
      push("due_soon", "low", t, t.due_date, msg("alerts.messages.dueSoon", { task: t.title, when, date: short(t.due_date) }));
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
    const values = { task: t.title, blocker: first.title, when: relativeDueLabel(first.due_date!, today) };
    push(
      "blocked_by_overdue",
      "medium",
      t,
      first.due_date,
      blockers.length > 1
        ? msg("alerts.messages.blockedMore", { ...values, count: blockers.length - 1 })
        : msg("alerts.messages.blocked", values),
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
      message: c.message,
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

/**
 * A to-do reminder whose time has come (open to-dos only): high, so the bell counts it, and keyed
 * by the reminder time so a new time rings again. Latest first.
 */
export function reminderAlerts(todos: RemindableTodo[], now: Date): TaskAlert[] {
  return dueReminders(todos, now, new Set()).map((t) => ({
    key: reminderKey(t.id, t.remind_at!),
    type: "reminder" as const,
    severity: "high" as const,
    message: msg("alerts.messages.reminder", { task: t.title }),
    task_id: t.id,
    task_title: t.title,
    href: todoHref(t.id),
    date: todayISO(new Date(t.remind_at!)),
  }));
}

/** An invite to a shared project (high: the bell counts it until it is answered or reviewed). */
export function inviteAlerts(
  invites: { id: string; project_name: string; inviter_name: string | null; created_at: string }[],
): TaskAlert[] {
  return invites.map((i) => ({
    key: alertKey("invite", i.id, "pending"),
    type: "invite" as const,
    severity: "high" as const,
    message: i.inviter_name
      ? msg("alerts.messages.invite", { name: i.inviter_name, project: i.project_name })
      : msg("alerts.messages.inviteNoName", { project: i.project_name }),
    task_id: i.id,
    task_title: i.project_name,
    href: inviteLinkPath(i.id),
    date: null,
  }));
}

/**
 * New chat messages in a project (medium). Keyed by the latest message time, so «تمت المراجعة»
 * hides it until someone writes again; opening the chat clears it.
 */
export function messageAlerts(
  unread: { project_id: string; project_name: string; unread: number; last_at: string }[],
): TaskAlert[] {
  return unread
    .filter((u) => u.unread > 0)
    .sort((a, b) => (a.last_at < b.last_at ? 1 : -1))
    .map((u) => ({
      key: alertKey("message", u.project_id, String(new Date(u.last_at).getTime())),
      type: "message" as const,
      severity: "medium" as const,
      message: msg("alerts.messages.newMessages", { count: u.unread, project: u.project_name }),
      task_id: u.project_id,
      task_title: u.project_name,
      href: projectHref(u.project_id, "chat"),
      date: null,
    }));
}

/** Opens the to-do's detail panel («الكل» shows every to-do). */
export const todoHref = (id: string) => `/dashboard/todos?list=all&todo=${id}`;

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
