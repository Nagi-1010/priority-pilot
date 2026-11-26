import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import type { DashboardProject, DashboardTask } from "@/lib/dashboard/types";
import type { TaskStatus } from "@/components/ui/StatusBadge";
import { isTaskStatus, isUuid } from "./validation";

/** A task with everything the edit form needs. */
export type TaskDetail = DashboardTask & { description: string | null; depends_on: string[] };

export type TaskOption = { id: string; title: string; project_id: string | null };
export type ProjectOption = { id: string; name: string };
export type TaskFormOptions = { projects: ProjectOption[]; tasks: TaskOption[] };

const DETAIL_COLUMNS =
  "id, title, description, impact, effort, status, due_date, project_id, assignee_name, blocks_others, updated_at";

/** Projects and tasks for the selects in the task form. Reads the session → inside <Suspense>. */
export const getTaskFormOptions = cache(async (): Promise<TaskFormOptions> => {
  await getCurrentUser();
  const supabase = await createClient();
  const [projects, tasks] = await Promise.all([
    supabase.from("projects").select("id, name").order("created_at", { ascending: true }),
    supabase.from("tasks").select("id, title, project_id").order("created_at", { ascending: true }),
  ]);
  if (projects.error) console.error("[tasks] project options failed:", projects.error.message);
  if (tasks.error) console.error("[tasks] task options failed:", tasks.error.message);
  return { projects: projects.data ?? [], tasks: tasks.data ?? [] };
});

export type TaskFilters = { q: string; project: string; status: TaskStatus | "" };

export function parseTaskFilters(sp: Record<string, string | string[] | undefined>): TaskFilters {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };
  const project = one("project");
  const status = one("status");
  return {
    q: one("q").slice(0, 100),
    project: project === "none" || isUuid(project) ? project : "",
    status: isTaskStatus(status) ? status : "",
  };
}

/** A quoted `ilike` value for PostgREST `or()`: drops LIKE wildcards and filter syntax characters. */
function likePattern(q: string) {
  return `"%${q.replace(/[\\%_"(),*]/g, " ").trim()}%"`;
}

/** Tasks for "كل المهام", filtered on the server. RLS limits rows to the signed-in user. */
export async function getTasksPage(filters: TaskFilters) {
  await getCurrentUser();
  const supabase = await createClient();

  let query = supabase
    .from("tasks")
    .select(DETAIL_COLUMNS)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("impact", { ascending: false });
  if (filters.project === "none") query = query.is("project_id", null);
  else if (filters.project) query = query.eq("project_id", filters.project);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.q) {
    const p = likePattern(filters.q);
    query = query.or(`title.ilike.${p},description.ilike.${p},assignee_name.ilike.${p}`);
  }

  const [tasksRes, projectsRes, depsRes, totalRes] = await Promise.all([
    query,
    supabase.from("projects").select("id, name, goal, delivery_date").order("created_at", { ascending: true }),
    supabase.from("task_dependencies").select("task_id, depends_on_task_id"),
    supabase.from("tasks").select("id", { count: "exact", head: true }),
  ]);

  for (const r of [tasksRes, projectsRes, depsRes]) {
    if (r.error) console.error("[tasks] page query failed:", r.error.message);
  }

  const deps = new Map<string, string[]>();
  for (const d of depsRes.data ?? []) {
    deps.set(d.task_id, [...(deps.get(d.task_id) ?? []), d.depends_on_task_id]);
  }

  const tasks: TaskDetail[] = ((tasksRes.data ?? []) as Omit<TaskDetail, "depends_on">[]).map((t) => ({
    ...t,
    depends_on: deps.get(t.id) ?? [],
  }));

  return {
    today: todayISO(),
    tasks,
    projects: (projectsRes.data ?? []) as DashboardProject[],
    totalCount: totalRes.count ?? 0,
    loadError: Boolean(tasksRes.error || projectsRes.error || depsRes.error),
  };
}
