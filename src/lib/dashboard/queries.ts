import { cache } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import type { DependencyRow } from "@/lib/priority/score";
import { todayISO } from "./dates";
import type { DashboardProject, DashboardTask } from "./types";

const TASK_COLUMNS =
  "id, title, impact, effort, status, due_date, project_id, assignee_name, blocks_others, updated_at, priority_score, ai_reason";

/**
 * Everything the dashboard needs, in two queries. RLS limits both to the
 * signed-in user's rows. Reads cookies → render inside <Suspense>.
 */
export const getDashboardData = cache(async () => {
  const user = await getCurrentUser(); // also awaits connection() and redirects when signed out
  const supabase = await createClient();

  const [tasksRes, projectsRes, depsRes] = await Promise.all([
    supabase.from("tasks").select(TASK_COLUMNS).order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("projects").select("id, name, goal, delivery_date").order("created_at", { ascending: true }),
    supabase.from("task_dependencies").select("task_id, depends_on_task_id"),
  ]);

  if (tasksRes.error) console.error("[dashboard] tasks query failed:", tasksRes.error.message);
  if (projectsRes.error) console.error("[dashboard] projects query failed:", projectsRes.error.message);
  if (depsRes.error) console.error("[dashboard] dependencies query failed:", depsRes.error.message);

  return {
    user,
    today: todayISO(),
    tasks: (tasksRes.data ?? []) as DashboardTask[],
    projects: (projectsRes.data ?? []) as DashboardProject[],
    dependencies: (depsRes.data ?? []) as DependencyRow[],
    loadError: Boolean(tasksRes.error || projectsRes.error || depsRes.error),
  };
});

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

/** Open tasks past their due date — powers the bell badge on every page. */
export const getOverdueCount = cache(async (): Promise<number> => {
  await connection();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .neq("status", "done")
    .lt("due_date", todayISO());

  if (error) {
    console.error("[shell] overdue count failed:", error.message);
    return 0;
  }
  return count ?? 0;
});
