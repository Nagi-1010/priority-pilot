"use server";

import { refresh } from "next/cache";
import { msg, type Msg } from "@/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { hasErrors, type FieldErrors } from "@/lib/auth/validation";
import { todayISO } from "@/lib/dashboard/dates";
import { PROJECT_FILES_BUCKET } from "@/lib/sharing/queries";
import { buildSeed } from "@/lib/tasks/seed";
import {
  isTaskStatus,
  isUuid,
  readProjectForm,
  readTaskForm,
  validateProject,
  validateTask,
  type ProjectField,
  type TaskField,
} from "@/lib/tasks/validation";

export type FormState<Field extends string> = {
  error?: Msg;
  fieldErrors?: FieldErrors<Field>;
  /** Set on success so the client can close the dialog (changes on every save). */
  savedAt?: number;
};
export type ProjectFormState = FormState<ProjectField>;
export type TaskFormState = FormState<TaskField>;
/** Errors are messages (translated by the client), so actions don't need the language. */
export type ActionResult = { error?: Msg };

const NO_PERMISSION = msg("actions.noPermission");

function dbError(error: { code?: string; message: string }, fallback: Msg): Msg {
  console.error("[actions]", error.code, error.message);
  return error.code === "42501" ? NO_PERMISSION : fallback;
}

// ── Projects ────────────────────────────────────────────────────────────────

export async function saveProject(_prev: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  await getCurrentUser();
  const input = readProjectForm(formData);
  const fieldErrors = validateProject(input);
  if (hasErrors(fieldErrors)) return { fieldErrors };
  if (input.id && !isUuid(input.id)) return { error: msg("actions.projectNotFound") };

  const row = { name: input.name, goal: input.goal || null, delivery_date: input.deliveryDate || null };
  const supabase = await createClient();
  const { data, error } = input.id
    ? await supabase.from("projects").update(row).eq("id", input.id).select("id")
    : await supabase.from("projects").insert(row).select("id");

  if (error) return { error: dbError(error, msg("actions.projectSaveFailed")) };
  if (!data?.length) return { error: msg("actions.projectNotEditable") };

  refresh();
  return { savedAt: Date.now() };
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!isUuid(id)) return { error: msg("actions.projectNotFound") };
  const supabase = await createClient();
  // Owner only (RLS too). Checked first so a member never removes their own uploads by trying.
  const { data: project } = await supabase.from("projects").select("id").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!project) return { error: msg("actions.projectNotEditable") };

  // Deleting the project removes the file rows (cascade) but not the bytes in Storage.
  const { data: files } = await supabase.from("project_files").select("path").eq("project_id", id);
  if (files?.length) {
    const { error: storageError } = await supabase.storage
      .from(PROJECT_FILES_BUCKET)
      .remove(files.map((f) => f.path as string));
    if (storageError) return { error: dbError(storageError, msg("actions.projectDeleteFailed")) };
  }

  const { error } = await supabase.from("projects").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return { error: dbError(error, msg("actions.projectDeleteFailed")) };
  refresh();
  return {};
}

// ── Tasks ───────────────────────────────────────────────────────────────────

/** True when `from` already (transitively) depends on `target`. */
function reaches(graph: Map<string, string[]>, from: string, target: string) {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === target) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    stack.push(...(graph.get(cur) ?? []));
  }
  return false;
}

export async function saveTask(_prev: TaskFormState, formData: FormData): Promise<TaskFormState> {
  await getCurrentUser();
  const input = readTaskForm(formData);
  const fieldErrors = validateTask(input);
  if (hasErrors(fieldErrors)) return { fieldErrors };
  if (input.id && !isUuid(input.id)) return { error: msg("actions.taskNotFound") };

  const supabase = await createClient();

  // A dependency may not (directly or indirectly) depend on this task already.
  if (input.id && input.dependsOn.length) {
    const { data: deps, error } = await supabase.from("task_dependencies").select("task_id, depends_on_task_id");
    if (error) return { error: dbError(error, msg("actions.dependencyCheckFailed")) };
    const graph = new Map<string, string[]>();
    for (const d of deps ?? []) {
      if (d.task_id === input.id) continue; // these are being replaced
      graph.set(d.task_id, [...(graph.get(d.task_id) ?? []), d.depends_on_task_id]);
    }
    if (input.dependsOn.some((d) => reaches(graph, d, input.id))) {
      return { fieldErrors: { dependsOn: msg("actions.circularDependency") } };
    }
  }

  const row = {
    title: input.title,
    description: input.description || null,
    project_id: input.projectId || null,
    assignee_name: input.assigneeName || null,
    impact: input.impact,
    effort: input.effort,
    due_date: input.dueDate || null,
    status: input.status,
    blocks_others: input.blocksOthers,
  };

  const { data, error } = input.id
    ? await supabase.from("tasks").update(row).eq("id", input.id).select("id")
    : await supabase.from("tasks").insert(row).select("id");

  if (error) return { error: dbError(error, msg("actions.taskSaveFailed")) };
  const taskId = data?.[0]?.id as string | undefined;
  if (!taskId) return { error: msg("actions.taskNotEditable") };

  // Replace the dependency set.
  if (input.id) {
    const { error: delError } = await supabase.from("task_dependencies").delete().eq("task_id", taskId);
    if (delError) return { error: dbError(delError, msg("actions.dependencyUpdateFailed")) };
  }
  if (input.dependsOn.length) {
    const { error: depError } = await supabase
      .from("task_dependencies")
      .insert(input.dependsOn.map((d) => ({ task_id: taskId, depends_on_task_id: d })));
    if (depError) return { error: dbError(depError, msg("actions.dependencySaveFailed")) };
  }

  refresh();
  return { savedAt: Date.now() };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("actions.taskNotFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { error: dbError(error, msg("actions.taskDeleteFailed")) };
  refresh();
  return {};
}

export async function setTaskStatus(id: string, status: string): Promise<ActionResult> {
  await getCurrentUser();
  if (!isUuid(id) || !isTaskStatus(status)) return { error: msg("actions.statusInvalid") };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
  if (error) return { error: dbError(error, msg("actions.statusFailed")) };
  refresh();
  return {};
}

// ── Alerts («تمت المراجعة») ─────────────────────────────────────────────────

/** "type:task-uuid:date" as built by `alertKey()` in lib/alerts/alerts.ts. */
const ALERT_KEY = /^[a-z_.]{3,40}:[0-9a-f-]{36}:[0-9a-z~#-]{1,40}$/;
const MAX_ALERT_KEYS = 200;

export async function dismissAlerts(keys: string[]): Promise<ActionResult> {
  const user = await getCurrentUser();
  const unique = [...new Set(Array.isArray(keys) ? keys : [])];
  if (!unique.length || unique.length > MAX_ALERT_KEYS || !unique.every((k) => typeof k === "string" && ALERT_KEY.test(k))) {
    return { error: msg("actions.alertInvalid") };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("dismissed_alerts")
    .upsert(
      unique.map((alert_key) => ({ user_id: user.id, alert_key })),
      { onConflict: "user_id,alert_key", ignoreDuplicates: true },
    );
  if (error) return { error: dbError(error, msg("actions.reviewFailed")) };
  refresh();
  return {};
}

// ── Dev-only demo data ──────────────────────────────────────────────────────

export async function seedDemoData(): Promise<ActionResult> {
  if (process.env.NODE_ENV === "production") return { error: msg("actions.seedDevOnly") };
  await getCurrentUser();
  const supabase = await createClient();
  const seed = buildSeed(todayISO());

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert(seed.project)
    .select("id")
    .single();
  if (projectError || !project) {
    return { error: dbError(projectError ?? { message: "no row" }, msg("actions.seedProjectFailed")) };
  }

  const { data: tasks, error: tasksError } = await supabase
    .from("tasks")
    .insert(seed.tasks.map((t) => ({ ...t.row, project_id: project.id })))
    .select("id, title");
  if (tasksError || !tasks) {
    return { error: dbError(tasksError ?? { message: "no rows" }, msg("actions.seedTasksFailed")) };
  }

  const idByKey = new Map(seed.tasks.map((t) => [t.key, tasks.find((r) => r.title === t.row.title)?.id]));
  const deps = seed.tasks.flatMap((t) =>
    t.dependsOn.map((key) => ({ task_id: idByKey.get(t.key)!, depends_on_task_id: idByKey.get(key)! })),
  );
  if (deps.length) {
    const { error } = await supabase.from("task_dependencies").insert(deps);
    if (error) return { error: dbError(error, msg("actions.seedDepsFailed")) };
  }

  refresh();
  return {};
}
