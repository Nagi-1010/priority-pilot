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

/**
 * Top-bar search as the user types: their own tasks (by title, they open in «كل المهام») and every
 * project they can see by name, shared ones included (they open on the project page).
 */
export async function searchAction(query: string): Promise<SearchResults> {
  const user = await getCurrentUser();
  const q = String(query ?? "").trim().slice(0, 80);
  if (q.length < 2) return EMPTY;

  const supabase = await createClient();
  const pattern = likePattern(q);
  const [tasksRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status, projects(name)")
      .eq("owner_id", user.id)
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
