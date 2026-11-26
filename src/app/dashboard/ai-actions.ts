"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import { AI_FAILURE_MESSAGES } from "@/lib/ai/client";
import { analyzeConflictsWithAi, type AiConflict } from "@/lib/ai/conflicts";
import { explainPriority } from "@/lib/ai/explain";
import { detectConflicts, type ConflictTask } from "@/lib/priority/conflicts";
import { withPriority, type DependencyRow } from "@/lib/priority/score";
import { isUuid } from "@/lib/tasks/validation";

export type ExplainResult = { ok: true; reason: string } | { ok: false; message: string };
export type AnalyzeResult = { ok: true; conflicts: AiConflict[] } | { ok: false; message: string };

type TaskRow = ConflictTask & { description: string | null; assignee_name: string | null };

async function loadTasks() {
  const supabase = await createClient();
  const [tasksRes, depsRes] = await Promise.all([
    supabase.from("tasks").select("id, title, description, assignee_name, impact, effort, due_date, status, blocks_others"),
    supabase.from("task_dependencies").select("task_id, depends_on_task_id"),
  ]);
  if (tasksRes.error || depsRes.error) {
    console.error("[ai-actions] load failed:", tasksRes.error?.message ?? depsRes.error?.message);
    return null;
  }
  return { supabase, tasks: (tasksRes.data ?? []) as TaskRow[], deps: (depsRes.data ?? []) as DependencyRow[] };
}

/** «اشرح بالذكاء الاصطناعي»: one Claude call, saved to ai_reason + priority_score. */
export async function explainTaskAction(taskId: string): Promise<ExplainResult> {
  await getCurrentUser();
  if (!isUuid(taskId)) return { ok: false, message: "المهمة غير موجودة." };
  const data = await loadTasks();
  if (!data) return { ok: false, message: AI_FAILURE_MESSAGES.error };

  const today = todayISO();
  const scored = withPriority(data.tasks, data.deps, today).find((t) => t.id === taskId);
  if (!scored) return { ok: false, message: "المهمة غير موجودة." };

  const byId = new Map(data.tasks.map((t) => [t.id, t]));
  const blocks = data.deps
    .filter((d) => d.depends_on_task_id === taskId)
    .map((d) => byId.get(d.task_id))
    .filter((t) => t && t.status !== "done")
    .map((t) => t!.title);
  const dependsOn = data.deps
    .filter((d) => d.task_id === taskId)
    .map((d) => byId.get(d.depends_on_task_id))
    .filter(Boolean)
    .map((t) => ({ title: t!.title, done: t!.status === "done" }));

  const result = await explainPriority({ task: scored, priority: scored.priority, today, blocks, dependsOn });
  if (!result.ok) return { ok: false, message: AI_FAILURE_MESSAGES[result.reason] };

  const { error } = await data.supabase
    .from("tasks")
    .update({ ai_reason: result.data, priority_score: scored.priority.score })
    .eq("id", taskId);
  if (error) console.error("[ai-actions] saving ai_reason failed:", error.message); // still show the text

  refresh();
  return { ok: true, reason: result.data };
}

/** «حلّل بالذكاء الاصطناعي»: rules find the conflicts, Claude only rewrites and ranks them. */
export async function analyzeConflictsAction(): Promise<AnalyzeResult> {
  await getCurrentUser();
  const data = await loadTasks();
  if (!data) return { ok: false, message: AI_FAILURE_MESSAGES.error };

  const conflicts = detectConflicts(data.tasks, data.deps, todayISO());
  if (conflicts.length === 0) return { ok: true, conflicts: [] };

  const involved = new Set(conflicts.flatMap((c) => c.task_ids));
  const titles = new Map(data.tasks.filter((t) => involved.has(t.id)).map((t) => [t.id, t.title]));
  const result = await analyzeConflictsWithAi(conflicts, titles);
  return result.ok ? { ok: true, conflicts: result.data } : { ok: false, message: AI_FAILURE_MESSAGES[result.reason] };
}
