import { addDays } from "@/lib/dashboard/dates";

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
  created_at: string;
};

export type TodoStep = { id: string; todo_id: string; title: string; done: boolean; created_at: string };
export type TodoList = { id: string; name: string };

export const SMART_LISTS = ["myday", "important", "planned", "tasks"] as const;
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
    case "tasks":
      return todo.list_id === null;
    default:
      return todo.list_id === key;
  }
}

const newestFirst = (a: Todo, b: Todo) => b.created_at.localeCompare(a.created_at);

/**
 * A list's to-dos: open ones (planned → by due date; else starred first, newest first) and
 * done ones (most recently done first).
 */
export function listTodos(todos: Todo[], key: string, today: string) {
  const mine = todos.filter((t) => inList(t, key, today));
  const open = mine
    .filter((t) => !t.done)
    .sort((a, b) =>
      key === "planned"
        ? (a.due_date ?? "").localeCompare(b.due_date ?? "") || newestFirst(a, b)
        : Number(b.important) - Number(a.important) || newestFirst(a, b),
    );
  const done = mine.filter((t) => t.done).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));
  return { open, done };
}

/** Open to-dos per list key (smart lists + custom list ids), for the counters in the list menu. */
export function openCounts(todos: Todo[], lists: TodoList[], today: string): Record<string, number> {
  const keys = [...SMART_LISTS, ...lists.map((l) => l.id)];
  return Object.fromEntries(keys.map((k) => [k, todos.filter((t) => !t.done && inList(t, k, today)).length]));
}

export type DueGroup = "overdue" | "today" | "tomorrow" | "later";

/** Where a planned to-do falls («مخطط» groups). */
export function dueGroup(due: string, today: string): DueGroup {
  if (due < today) return "overdue";
  if (due === today) return "today";
  if (due === addDays(today, 1)) return "tomorrow";
  return "later";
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
