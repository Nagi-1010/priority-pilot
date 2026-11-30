import { addDays, weekRange } from "@/lib/dashboard/dates";
import type { RepeatUnit } from "./recurrence";

/** Personal to-dos (Microsoft To Do style), kept apart from project tasks. Pure helpers. */

export type Todo = {
  id: string;
  list_id: string | null;
  title: string;
  note: string | null;
  done: boolean;
  done_at: string | null;
  important: boolean;
  /** In «يومي» only on this day (it resets itself the next day, like To Do). */
  my_day: string | null;
  due_date: string | null;
  start_date: string | null;
  remind_at: string | null;
  repeat_unit: RepeatUnit | null;
  repeat_every: number;
  repeat_days: number[] | null;
  /** Manual order; null = never dragged (newest first, above the ordered ones). */
  position: number | null;
  /** The repeating to-do this one follows (created when that one was completed). */
  repeat_source_id: string | null;
  created_at: string;
};

export type TodoStep = { id: string; todo_id: string; title: string; done: boolean; created_at: string };

export const LIST_COLORS = ["brand", "violet", "success", "warning", "info", "danger"] as const;
export type ListColor = (typeof LIST_COLORS)[number];
export type TodoList = { id: string; name: string; color: ListColor; icon: string | null };

export const SMART_LISTS = ["myday", "important", "planned", "all", "completed", "tasks"] as const;
export type SmartList = (typeof SMART_LISTS)[number];
export const isSmartList = (v: string): v is SmartList => (SMART_LISTS as readonly string[]).includes(v);

export function inList(todo: Todo, key: string, today: string): boolean {
  switch (key) {
    case "myday":
      return todo.my_day === today;
    case "important":
      return todo.important;
    case "planned":
      return todo.due_date !== null;
    case "all":
      return true;
    case "completed":
      return todo.done;
    case "tasks":
      return todo.list_id === null;
    default:
      return todo.list_id === key;
  }
}

export const SORTS = ["manual", "importance", "due", "alpha", "created"] as const;
export type SortKey = (typeof SORTS)[number];
export const isSort = (v: string): v is SortKey => (SORTS as readonly string[]).includes(v);

const newestFirst = (a: Todo, b: Todo) => b.created_at.localeCompare(a.created_at);
const byDue = (a: Todo, b: Todo) =>
  a.due_date === b.due_date ? 0 : a.due_date === null ? 1 : b.due_date === null ? -1 : a.due_date.localeCompare(b.due_date);

/** Never-dragged to-dos first (newest first), then by position. */
function manual(a: Todo, b: Todo): number {
  if (a.position === null && b.position === null) return newestFirst(a, b);
  if (a.position === null) return -1;
  if (b.position === null) return 1;
  return a.position - b.position || newestFirst(a, b);
}

export function sortTodos(todos: Todo[], sort: SortKey, locale: string): Todo[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const cmp: Record<SortKey, (a: Todo, b: Todo) => number> = {
    manual,
    importance: (a, b) => Number(b.important) - Number(a.important) || byDue(a, b) || manual(a, b),
    due: (a, b) => byDue(a, b) || manual(a, b),
    alpha: (a, b) => collator.compare(a.title, b.title) || newestFirst(a, b),
    created: newestFirst,
  };
  return [...todos].sort(cmp[sort]);
}

/**
 * A list's to-dos: open ones in the chosen order («مخطط» is always by due date) and done ones
 * (most recently done first). «المنجزة» has only done ones.
 */
export function listTodos(todos: Todo[], key: string, today: string, sort: SortKey = "manual", locale = "ar") {
  const mine = todos.filter((t) => inList(t, key, today));
  const open = sortTodos(
    mine.filter((t) => !t.done),
    key === "planned" && sort === "manual" ? "due" : sort,
    locale,
  );
  const done = mine.filter((t) => t.done).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));
  return { open, done };
}

/** Open to-dos per list key (smart lists + custom list ids), for the counters in the list menu; «المنجزة» counts done ones. */
export function openCounts(todos: Todo[], lists: Pick<TodoList, "id">[], today: string): Record<string, number> {
  const keys = [...SMART_LISTS, ...lists.map((l) => l.id)];
  return Object.fromEntries(
    keys.map((k) => [k, todos.filter((t) => (k === "completed" || !t.done) && inList(t, k, today)).length]),
  );
}

export const DUE_GROUPS = ["overdue", "today", "tomorrow", "thisWeek", "later"] as const;
export type DueGroup = (typeof DUE_GROUPS)[number];

/** Where a planned to-do falls («مخطط» groups); «هذا الأسبوع» = after tomorrow, up to Saturday. */
export function dueGroup(due: string, today: string): DueGroup {
  if (due < today) return "overdue";
  if (due === today) return "today";
  if (due === addDays(today, 1)) return "tomorrow";
  if (due <= weekRange(today).end) return "thisWeek";
  return "later";
}

/**
 * «اقتراحات» for «يومي»: open to-dos not already in today's list — overdue, due today, and
 * yesterday's «يومي» left undone. Each to-do appears once (in that order of groups).
 */
export function myDaySuggestions(todos: Todo[], today: string) {
  const yesterday = addDays(today, -1);
  const pool = todos.filter((t) => !t.done && t.my_day !== today);
  const overdue = sortTodos(pool.filter((t) => t.due_date !== null && t.due_date < today), "due", "ar");
  const dueToday = pool.filter((t) => t.due_date === today);
  const taken = new Set([...overdue, ...dueToday].map((t) => t.id));
  const fromYesterday = pool.filter((t) => t.my_day === yesterday && !taken.has(t.id));
  return { overdue, dueToday, fromYesterday };
}

/** Positions 1…n for the ids in their new order (drag to reorder). */
export function reorderPositions(ids: string[]): { id: string; position: number }[] {
  return [...new Set(ids)].map((id, i) => ({ id, position: i + 1 }));
}

/** Steps done / total per to-do. */
export function stepCounts(steps: TodoStep[]): Map<string, { done: number; total: number }> {
  const map = new Map<string, { done: number; total: number }>();
  for (const s of steps) {
    const c = map.get(s.todo_id) ?? { done: 0, total: 0 };
    c.total += 1;
    if (s.done) c.done += 1;
    map.set(s.todo_id, c);
  }
  return map;
}

/** Description of the project task a to-do becomes («انقلها إلى مشروع»): its note + its steps. */
export function taskDescription(note: string | null, steps: Pick<TodoStep, "title" | "done">[]): string | null {
  const lines = steps.map((s) => `${s.done ? "☑" : "☐"} ${s.title}`);
  const text = [note?.trim() ?? "", lines.join("\n")].filter(Boolean).join("\n\n");
  return text ? text.slice(0, 2000) : null;
}
