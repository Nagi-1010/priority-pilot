"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";

export type SearchResults = {
  tasks: { id: string; title: string; status: string; project: string | null }[];
  projects: { id: string; name: string }[];
};

const LIMIT = 5;
const EMPTY: SearchResults = { tasks: [], projects: [] };

/** `%` and `_` are wildcards in ILIKE: search for them literally. */
const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Top-bar search: tasks (by title) and projects (by name) as the user types. RLS keeps it to their rows. */
export async function searchAction(query: string): Promise<SearchResults> {
  await getCurrentUser();
  const q = String(query ?? "").trim().slice(0, 80);
  if (q.length < 2) return EMPTY;

  const supabase = await createClient();
  const pattern = likePattern(q);
  const [tasksRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status, projects(name)")
      .ilike("title", pattern)
      .order("status", { ascending: true })
      .limit(LIMIT),
    supabase.from("projects").select("id, name").ilike("name", pattern).limit(LIMIT),
  ]);
  if (tasksRes.error || projectsRes.error) {
    console.error("[search]", tasksRes.error?.message ?? projectsRes.error?.message);
    return EMPTY;
  }

  return {
    tasks: (tasksRes.data ?? []).map((t) => {
      const project = t.projects as { name: string } | { name: string }[] | null;
      return {
        id: t.id,
        title: t.title,
        status: t.status,
        project: (Array.isArray(project) ? project[0]?.name : project?.name) ?? null,
      };
    }),
    projects: projectsRes.data ?? [],
  };
}
