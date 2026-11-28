import { msg, type Msg, type Translator } from "@/i18n/translate";
import { daysBetween, relativeDueLabel } from "@/lib/dashboard/dates";
import type { DependencyRow } from "./score";

/**
 * Deterministic conflict detection (no AI). Pure: same input → same output.
 * Claude only rewrites/ranks what this finds; it never sees the whole database.
 */

export const CONFLICT_TYPES = [
  "dependency_order", // a task is due before a task it depends on
  "circular_dependency",
  "overloaded_day", // open effort due on one day > DAY_CAPACITY_HOURS
  "missing_deadline", // high impact, no due date
  "overdue_blocker", // overdue and other tasks wait on it
] as const;
export type ConflictType = (typeof CONFLICT_TYPES)[number];
export type Severity = "high" | "medium" | "low";

export type Conflict = {
  type: ConflictType;
  task_ids: string[];
  severity: Severity;
  /** What's wrong and one practical fix, translated where shown (Claude may rewrite both). */
  message: Msg;
  suggestion: Msg;
  /** Machine-readable facts sent to Claude along with the message (dates, hours…). */
  facts: Record<string, string | number>;
};

/** Effort scale 1–5 → estimated hours (سهل جدًا ≈ ساعة … كبير جدًا ≈ يوم عمل). */
export const EFFORT_HOURS = [1, 2, 4, 6, 8] as const;
export const DAY_CAPACITY_HOURS = 6;
export const HIGH_IMPACT_MIN = 4;

export type ConflictTask = {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
  impact: number;
  effort: number;
  blocks_others: boolean;
};

export const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** Estimated hours for an effort value (1–5). */
export const effortHours = (effort: number) => EFFORT_HOURS[Math.min(5, Math.max(1, Math.round(effort))) - 1];
const hoursOf = effortHours;

/** "ساعتان"، "4 ساعات" / "2 hours". */
export function hoursLabel(n: number): Msg {
  return msg("time.hours", { count: n });
}
const short = (date: string) => ({ date, format: "short" as const });

/** Each cycle once, as a list of task ids in dependency order. */
function findCycles(deps: DependencyRow[], ids: Set<string>): string[][] {
  const graph = new Map<string, string[]>();
  for (const d of deps) {
    if (!ids.has(d.task_id) || !ids.has(d.depends_on_task_id)) continue;
    graph.set(d.task_id, [...(graph.get(d.task_id) ?? []), d.depends_on_task_id]);
  }
  const state = new Map<string, "visiting" | "done">();
  const stack: string[] = [];
  const cycles = new Map<string, string[]>();

  const visit = (id: string) => {
    state.set(id, "visiting");
    stack.push(id);
    for (const next of graph.get(id) ?? []) {
      if (state.get(next) === "visiting") {
        const cycle = stack.slice(stack.indexOf(next));
        cycles.set([...cycle].sort().join("|"), cycle);
      } else if (!state.has(next)) visit(next);
    }
    stack.pop();
    state.set(id, "done");
  };
  for (const id of graph.keys()) if (!state.has(id)) visit(id);
  return [...cycles.values()];
}

export function detectConflicts(tasks: ConflictTask[], deps: DependencyRow[], today: string): Conflict[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const isOpen = (t: ConflictTask) => t.status !== "done";
  const conflicts: Conflict[] = [];

  // أ) Due before one of its prerequisites.
  for (const d of deps) {
    const task = byId.get(d.task_id);
    const pre = byId.get(d.depends_on_task_id);
    if (!task || !pre || !isOpen(task) || !isOpen(pre) || !task.due_date || !pre.due_date) continue;
    if (task.due_date >= pre.due_date) continue;
    conflicts.push({
      type: "dependency_order",
      task_ids: [task.id, pre.id],
      severity: "high",
      message: msg("conflicts.rules.dependencyOrder.message", {
        task: task.title,
        due: short(task.due_date),
        pre: pre.title,
        preDue: short(pre.due_date),
      }),
      suggestion: msg("conflicts.rules.dependencyOrder.suggestion", { task: task.title, pre: pre.title }),
      facts: { task_due: task.due_date, prerequisite_due: pre.due_date },
    });
  }

  // ب) Circular dependencies (saveTask blocks new ones, but old/imported data may have them).
  for (const cycle of findCycles(deps, new Set(byId.keys()))) {
    const names = cycle.map((id) => byId.get(id)!.title);
    conflicts.push({
      type: "circular_dependency",
      task_ids: cycle,
      severity: "high",
      message: msg("conflicts.rules.circular.message", { names: names.join(" ⇄ ") }),
      suggestion: msg("conflicts.rules.circular.suggestion"),
      facts: { cycle_length: cycle.length },
    });
  }

  // ج) Days (today onward) with more open effort due than one person-day.
  const byDay = new Map<string, ConflictTask[]>();
  for (const t of tasks) {
    if (!isOpen(t) || !t.due_date || t.due_date < today) continue;
    byDay.set(t.due_date, [...(byDay.get(t.due_date) ?? []), t]);
  }
  for (const [day, list] of [...byDay].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const hours = list.reduce((sum, t) => sum + hoursOf(t.effort), 0);
    if (hours <= DAY_CAPACITY_HOURS || list.length < 2) continue;
    conflicts.push({
      type: "overloaded_day",
      task_ids: list.map((t) => t.id),
      severity: hours >= DAY_CAPACITY_HOURS * 2 ? "high" : "medium",
      message: msg("conflicts.rules.overloadedDay.message", {
        day: short(day),
        tasks: msg("common.tasksCount", { count: list.length }),
        hours: hoursLabel(hours),
        capacity: hoursLabel(DAY_CAPACITY_HOURS),
      }),
      suggestion: msg("conflicts.rules.overloadedDay.suggestion"),
      facts: { day, estimated_hours: hours, capacity_hours: DAY_CAPACITY_HOURS },
    });
  }

  // د) High impact without a deadline.
  for (const t of tasks) {
    if (!isOpen(t) || t.due_date || t.impact < HIGH_IMPACT_MIN) continue;
    conflicts.push({
      type: "missing_deadline",
      task_ids: [t.id],
      severity: "medium",
      message: msg(t.impact >= 5 ? "conflicts.rules.missingDeadline.messageCritical" : "conflicts.rules.missingDeadline.messageHigh", {
        task: t.title,
        impact: t.impact,
      }),
      suggestion: msg("conflicts.rules.missingDeadline.suggestion"),
      facts: { impact: t.impact },
    });
  }

  // هـ) Overdue and blocking other open tasks.
  const openDependents = new Map<string, number>();
  for (const d of deps) {
    const dependent = byId.get(d.task_id);
    if (dependent && isOpen(dependent)) openDependents.set(d.depends_on_task_id, (openDependents.get(d.depends_on_task_id) ?? 0) + 1);
  }
  for (const t of tasks) {
    if (!isOpen(t) || !t.due_date || t.due_date >= today) continue;
    const waiting = openDependents.get(t.id) ?? 0;
    if (!waiting && !t.blocks_others) continue;
    const blockedIds = deps.filter((d) => d.depends_on_task_id === t.id && byId.get(d.task_id) && isOpen(byId.get(d.task_id)!)).map((d) => d.task_id);
    conflicts.push({
      type: "overdue_blocker",
      task_ids: [t.id, ...blockedIds],
      severity: "high",
      message: msg(waiting > 0 ? "conflicts.rules.overdueBlocker.message" : "conflicts.rules.overdueBlocker.messageFlag", {
        task: t.title,
        when: relativeDueLabel(t.due_date, today),
        count: waiting,
      }),
      suggestion: msg("conflicts.rules.overdueBlocker.suggestion"),
      facts: { due: t.due_date, overdue_days: daysBetween(t.due_date, today), waiting_tasks: waiting },
    });
  }

  return conflicts.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

/** What the UI shows: text in the reader's language, no internal facts; `source` says whether Claude wrote it. */
export type PanelConflict = Omit<Conflict, "facts" | "message" | "suggestion"> & {
  message: string;
  suggestion: string;
  source: "ai" | "rules";
};

export function toPanelConflict(c: Conflict, t: Translator): PanelConflict {
  return {
    type: c.type,
    task_ids: c.task_ids,
    severity: c.severity,
    message: t(c.message),
    suggestion: t(c.suggestion),
    source: "rules",
  };
}

/**
 * Conflicts touching one project. Detection runs over all tasks (dependencies and busy days cross
 * projects), then keeps the conflicts that involve at least one task of the project.
 * `projectId`: "" = all, "none" = tasks without a project.
 */
export function conflictsForProject(
  tasks: (ConflictTask & { project_id: string | null })[],
  deps: DependencyRow[],
  today: string,
  projectId: string,
): Conflict[] {
  const all = detectConflicts(tasks, deps, today);
  if (!projectId) return all;
  const wanted = projectId === "none" ? null : projectId;
  const inProject = new Set(tasks.filter((t) => t.project_id === wanted).map((t) => t.id));
  return all.filter((c) => c.task_ids.some((id) => inProject.has(id)));
}

/** id → title for every task the conflicts mention (for links in the panel). */
export function taskTitles(tasks: { id: string; title: string }[], conflicts: { task_ids: string[] }[]) {
  const involved = new Set(conflicts.flatMap((c) => c.task_ids));
  return Object.fromEntries(tasks.filter((t) => involved.has(t.id)).map((t) => [t.id, t.title]));
}
