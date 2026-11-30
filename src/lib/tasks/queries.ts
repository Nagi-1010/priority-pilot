import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import type { DashboardProject, DashboardTask } from "@/lib/dashboard/types";
import { byPriority, withPriority, type DependencyRow, type PriorityResult } from "@/lib/priority/score";
import type { TaskStatus } from "@/components/ui/StatusBadge";
import { isTaskStatus, isUuid } from "./validation";

/** A task with everything the edit form needs. */
export type TaskDetail = DashboardTask & { description: string | null; depends_on: string[] };

/** A task row in "كل المهام": the detail plus its computed priority. */
export type ScoredTaskDetail = TaskDetail & { priority: PriorityResult; blocked: boolean };

export type TaskOption = { id: string; title: string; project_id: string | null };
export type ProjectOption = { id: string; name: string };
export type TaskFormOptions = {
  projects: ProjectOption[];
  tasks: TaskOption[];
  /** Shared project page: the task stays in this project (no project picker). */
  lockedProjectId?: string;
  /** Names suggested for «المسؤول» (the project's people); the field stays free text. */
  assignees?: string[];
};

const DETAIL_COLUMNS =
  "id, title, description, impact, effort, status, due_date, project_id, assignee_name, blocks_others, updated_at, priority_score, ai_reason";

/** Projects and tasks for the selects in the task form. Reads the session → inside <Suspense>. */
export const getTaskFormOptions = cache(async (): Promise<TaskFormOptions> => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  // Own projects and tasks only (shared projects have their own page with their own options).
  const [projects, tasks] = await Promise.all([
    supabase.from("projects").select("id, name").eq("owner_id", user.id).order("created_at", { ascending: true }),
    supabase.from("tasks").select("id, title, project_id").eq("owner_id", user.id).order("created_at", { ascending: true }),
  ]);
  if (projects.error) console.error("[tasks] project options failed:", projects.error.message);
  if (tasks.error) console.error("[tasks] task options failed:", tasks.error.message);
  return { projects: projects.data ?? [], tasks: tasks.data ?? [] };
});

export type TaskSort = "priority" | "due";
export type TaskFilters = { q: string; project: string; status: TaskStatus | ""; sort: TaskSort };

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
    sort: one("sort") === "due" ? "due" : "priority",
  };
}

/** A quoted `ilike` value for PostgREST `or()`: drops LIKE wildcards and filter syntax characters. */
function likePattern(q: string) {
  return `"%${q.replace(/[\\%_"(),*]/g, " ").trim()}%"`;
}

/**
 * Tasks for "كل المهام", filtered on the server: the user's own tasks. With `sharedProjectId` it
 * lists one project the user can see (owned or shared with them) for the project page instead.
 */
export async function getTasksPage(filters: TaskFilters, sharedProjectId?: string) {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const [scopeColumn, scopeValue] = sharedProjectId ? ["project_id", sharedProjectId] : ["owner_id", user.id];

  let query = supabase
    .from("tasks")
    .select(DETAIL_COLUMNS)
    .eq(scopeColumn, scopeValue)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("impact", { ascending: false });
  // Sorting by score happens below, after scoring.
  if (filters.project === "none") query = query.is("project_id", null);
  else if (filters.project) query = query.eq("project_id", filters.project);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.q) {
    const p = likePattern(filters.q);
    query = query.or(`title.ilike.${p},description.ilike.${p},assignee_name.ilike.${p}`);
  }

  const [tasksRes, projectsRes, depsRes, totalRes] = await Promise.all([
    query,
    (sharedProjectId
      ? supabase.from("projects").select("id, name, goal, delivery_date").eq("id", sharedProjectId)
      : supabase.from("projects").select("id, name, goal, delivery_date").eq("owner_id", user.id)
    ).order("created_at", { ascending: true }),
    supabase.from("task_dependencies").select("task_id, depends_on_task_id"),
    // Every task's status (not just the filtered ones), so blocked/score stay right under filters.
    supabase.from("tasks").select("id, status").eq(scopeColumn, scopeValue),
  ]);

  for (const r of [tasksRes, projectsRes, depsRes, totalRes]) {
    if (r.error) console.error("[tasks] page query failed:", r.error.message);
  }

  const deps = new Map<string, string[]>();
  for (const d of depsRes.data ?? []) {
    deps.set(d.task_id, [...(deps.get(d.task_id) ?? []), d.depends_on_task_id]);
  }

  const details: TaskDetail[] = ((tasksRes.data ?? []) as Omit<TaskDetail, "depends_on">[]).map((t) => ({
    ...t,
    depends_on: deps.get(t.id) ?? [],
  }));

  const all = totalRes.data ?? [];
  const statusById = new Map(all.map((t) => [t.id as string, t.status as string]));
  const today = todayISO();
  const tasks: ScoredTaskDetail[] = withPriority(details, (depsRes.data ?? []) as DependencyRow[], today, statusById);
  // Done tasks always sink to the bottom; the query already returned due-date order.
  const doneLast = (a: ScoredTaskDetail, b: ScoredTaskDetail) => Number(a.status === "done") - Number(b.status === "done");
  tasks.sort(filters.sort === "due" ? doneLast : (a, b) => doneLast(a, b) || byPriority(a, b));

  return {
    today,
    tasks,
    projects: (projectsRes.data ?? []) as DashboardProject[],
    totalCount: all.length,
    loadError: Boolean(tasksRes.error || projectsRes.error || depsRes.error || totalRes.error),
  };
}
