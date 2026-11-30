"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getActionT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import { AI_FAILURE_MESSAGES } from "@/lib/ai/client";
import { analyzeConflictsWithAi, type AiConflict } from "@/lib/ai/conflicts";
import { explainPriority } from "@/lib/ai/explain";
import { summarizeWeek } from "@/lib/ai/weekly";
import { writeProjectReport } from "@/lib/ai/project";
import { projectReport, projectStats } from "@/lib/reports/project";
import { getDashboardData } from "@/lib/dashboard/queries";
import { parseReportWeek, weeklyReport } from "@/lib/reports/weekly";
import { conflictsForProject, toPanelConflict, type ConflictTask } from "@/lib/priority/conflicts";
import { withPriority, type DependencyRow } from "@/lib/priority/score";
import { isUuid } from "@/lib/tasks/validation";

export type ExplainResult = { ok: true; reason: string } | { ok: false; message: string };
export type SummaryResult = { ok: true; summary: string } | { ok: false; message: string };
export type ProjectReportResult = { ok: true } | { ok: false; message: string };
export type ConflictsResult =
  | { ok: true; conflicts: AiConflict[]; titles: Record<string, string> }
  | { ok: false; message: string };

type TaskRow = ConflictTask & { description: string | null; assignee_name: string | null; project_id: string | null };

/** "" = all projects, "none" = tasks without a project, otherwise a project id. */
const isProjectFilter = (v: string) => v === "" || v === "none" || isUuid(v);

/** The user's own tasks (shared projects are not part of their AI insight). */
async function loadTasks() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const [tasksRes, depsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, description, assignee_name, project_id, impact, effort, due_date, status, blocks_others")
      .eq("owner_id", user.id),
    supabase.from("task_dependencies").select("task_id, depends_on_task_id"),
  ]);
  if (tasksRes.error || depsRes.error) {
    console.error("[ai-actions] load failed:", tasksRes.error?.message ?? depsRes.error?.message);
    return null;
  }
  return { supabase, tasks: (tasksRes.data ?? []) as TaskRow[], deps: (depsRes.data ?? []) as DependencyRow[] };
}

/** «اشرح بالذكاء الاصطناعي»: one Claude call (in the user's language), saved to ai_reason + priority_score. */
export async function explainTaskAction(taskId: string): Promise<ExplainResult> {
  await getCurrentUser();
  const t = await getActionT();
  if (!isUuid(taskId)) return { ok: false, message: t("ai.taskNotFound") };
  const data = await loadTasks();
  if (!data) return { ok: false, message: t(AI_FAILURE_MESSAGES.error) };

  const today = todayISO();
  const scored = withPriority(data.tasks, data.deps, today).find((t) => t.id === taskId);
  if (!scored) return { ok: false, message: t("ai.taskNotFound") };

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

  const result = await explainPriority({ task: scored, priority: scored.priority, today, blocks, dependsOn }, t);
  if (!result.ok) return { ok: false, message: t(AI_FAILURE_MESSAGES[result.reason]) };

  const { error } = await data.supabase
    .from("tasks")
    .update({ ai_reason: result.data, priority_score: scored.priority.score })
    .eq("id", taskId);
  if (error) console.error("[ai-actions] saving ai_reason failed:", error.message); // still show the text

  refresh();
  return { ok: true, reason: result.data };
}

/** Rule-based conflicts for one project (or all), plus the titles needed to link each task. */
async function detect(projectId: string) {
  const data = await loadTasks();
  if (!data) return null;
  const conflicts = conflictsForProject(data.tasks, data.deps, todayISO(), projectId);
  const involved = new Set(conflicts.flatMap((c) => c.task_ids));
  const titles = Object.fromEntries(data.tasks.filter((t) => involved.has(t.id)).map((t) => [t.id, t.title]));
  return { conflicts, titles };
}

/** «افحص التعارضات»: re-runs the rules on fresh data. No AI, no cost. */
export async function checkConflictsAction(projectId = ""): Promise<ConflictsResult> {
  await getCurrentUser();
  const t = await getActionT();
  if (!isProjectFilter(projectId)) return { ok: false, message: t("ai.projectNotFound") };
  const found = await detect(projectId);
  if (!found) return { ok: false, message: t("conflicts.checkFailed") };
  return { ok: true, conflicts: found.conflicts.map((c) => toPanelConflict(c, t)), titles: found.titles };
}

/** «حلّل بالذكاء الاصطناعي»: rules find the conflicts, Claude only rewrites and ranks them. */
export async function analyzeConflictsAction(projectId = ""): Promise<ConflictsResult> {
  await getCurrentUser();
  const t = await getActionT();
  if (!isProjectFilter(projectId)) return { ok: false, message: t("ai.projectNotFound") };
  const found = await detect(projectId);
  if (!found) return { ok: false, message: t(AI_FAILURE_MESSAGES.error) };
  if (found.conflicts.length === 0) return { ok: true, conflicts: [], titles: {} };

  const result = await analyzeConflictsWithAi(found.conflicts, new Map(Object.entries(found.titles)), t);
  return result.ok
    ? { ok: true, conflicts: result.data, titles: found.titles }
    : { ok: false, message: t(AI_FAILURE_MESSAGES[result.reason]) };
}

/** «لخّص بالذكاء الاصطناعي» on the weekly report: one Claude call over this week's numbers. Not saved. */
export async function summarizeWeekAction(week?: unknown): Promise<SummaryResult> {
  const t = await getActionT();
  const { today, tasks, dependencies, loadError } = await getDashboardData(); // also checks the session
  if (loadError) return { ok: false, message: t(AI_FAILURE_MESSAGES.error) };
  const result = await summarizeWeek(weeklyReport(tasks, dependencies, today, parseReportWeek(week)), t);
  return result.ok ? { ok: true, summary: result.data } : { ok: false, message: t(AI_FAILURE_MESSAGES[result.reason]) };
}

/**
 * «جهّز تقرير المشروع» / «إعادة التوليد»: the app computes the numbers, Claude writes the text, and both are
 * saved in project_reports (one per project). Failure → a calm notice; the computed report stays.
 */
export async function generateProjectReportAction(projectId: unknown): Promise<ProjectReportResult> {
  const t = await getActionT();
  if (typeof projectId !== "string" || !isUuid(projectId)) return { ok: false, message: t("actions.projectNotFound") };
  const { user, today, tasks, projects, dependencies, loadError } = await getDashboardData(); // also checks the session
  if (loadError) return { ok: false, message: t(AI_FAILURE_MESSAGES.error) };
  const project = projects.find((p) => p.id === projectId);
  if (!project) return { ok: false, message: t("actions.projectNotFound") };

  const report = projectReport(project.id, project.delivery_date, tasks, dependencies, today);
  const stats = projectStats(report, conflictsForProject(tasks, dependencies, today, project.id).length);
  const result = await writeProjectReport(project, report, stats, today, t);
  if (!result.ok) return { ok: false, message: t(AI_FAILURE_MESSAGES[result.reason]) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("project_reports")
    .upsert(
      { project_id: project.id, user_id: user.id, locale: t.locale, summary: result.data, stats },
      { onConflict: "project_id" },
    );
  if (error) {
    console.error("[ai:project] save failed:", error.code, error.message);
    return { ok: false, message: t("report.ai.saveFailed") };
  }
  refresh();
  return { ok: true };
}
