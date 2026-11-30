import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import type { Todo, TodoList, TodoStep } from "./lists";

/** The signed-in user's lists, to-dos and steps (RLS: own rows only). Reads cookies → inside <Suspense>. */
export async function getTodosData() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const [lists, todos, steps, projects] = await Promise.all([
    supabase.from("todo_lists").select("id, name, color, icon").order("created_at"),
    supabase
      .from("todos")
      .select(
        "id, list_id, title, note, done, done_at, important, my_day, due_date, start_date, remind_at, repeat_unit, repeat_every, repeat_days, position, repeat_source_id, created_at",
      ),
    supabase.from("todo_steps").select("id, todo_id, title, done, created_at").order("created_at"),
    supabase.from("projects").select("id, name").eq("owner_id", user.id).order("created_at"),
  ]);
  for (const r of [lists, todos, steps, projects]) if (r.error) console.error("[todos] query failed:", r.error.message);
  return {
    today: todayISO(),
    lists: (lists.data ?? []) as TodoList[],
    todos: (todos.data ?? []) as Todo[],
    steps: (steps.data ?? []) as TodoStep[],
    projects: (projects.data ?? []) as { id: string; name: string }[],
    loadError: Boolean(lists.error || todos.error || steps.error || projects.error),
  };
}
