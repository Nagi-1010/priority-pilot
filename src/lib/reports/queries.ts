import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import type { ProjectStats } from "./project";

export type SavedProjectReport = { summary: string; locale: "ar" | "en"; stats: ProjectStats; updated_at: string };

/** Claude's saved report for one project, or null (none yet / table missing). RLS: own projects only. */
export async function getSavedProjectReport(projectId: string): Promise<SavedProjectReport | null> {
  await getCurrentUser(); // waits for the request (Cache Components) before the client reads the clock
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_reports")
    .select("summary, locale, stats, updated_at")
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) console.error("[reports] project report query failed:", error.message);
  return (data as SavedProjectReport | null) ?? null;
}

/** Ids of the projects that already have a saved report (for the project cards). */
export async function getReportedProjectIds(): Promise<Set<string>> {
  await getCurrentUser(); // waits for the request (Cache Components) before the client reads the clock
  const supabase = await createClient();
  const { data, error } = await supabase.from("project_reports").select("project_id");
  if (error) console.error("[reports] project reports query failed:", error.message);
  return new Set((data ?? []).map((r) => r.project_id as string));
}
