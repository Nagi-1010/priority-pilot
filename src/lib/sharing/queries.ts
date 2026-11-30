import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { isMemberRole, isProjectRole, type MemberRole, type ProjectRole } from "./roles";

export { PROJECT_FILES_BUCKET } from "./roles";

/**
 * Sharing reads (server only). Every query runs as the signed-in user, so RLS and the
 * SECURITY DEFINER functions in the 08.3 migration decide what comes back.
 * All of these read cookies → call them inside <Suspense>.
 */

export type Person = {
  project_id: string;
  user_id: string;
  name: string;
  email: string;
  role: ProjectRole;
  joined_at: string;
};

export type SharedProject = {
  id: string;
  name: string;
  goal: string | null;
  delivery_date: string | null;
  owner_id: string;
  created_at: string;
};

export type ProjectAccess = { project: SharedProject; role: ProjectRole; userId: string; userEmail: string };

/** The project and the caller's role in it, or null when they can't see it. */
export const getProjectAccess = cache(async (projectId: string): Promise<ProjectAccess | null> => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data: project, error } = await supabase
    .from("projects")
    .select("id, name, goal, delivery_date, owner_id, created_at")
    .eq("id", projectId)
    .maybeSingle();
  if (error) console.error("[sharing] project query failed:", error.message);
  if (!project) return null;

  if (project.owner_id === user.id) return { project, role: "owner", userId: user.id, userEmail: user.email };
  const { data: member } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!isMemberRole(member?.role)) return null;
  return { project, role: member.role, userId: user.id, userEmail: user.email };
});

/** Owner + members of the given projects, with names and emails (only projects the caller can see). */
export async function getProjectPeople(projectIds: string[]): Promise<Person[]> {
  if (!projectIds.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("project_people", { p_projects: projectIds });
  if (error) {
    console.error("[sharing] project_people failed:", error.message);
    return [];
  }
  return ((data ?? []) as Record<string, unknown>[])
    .filter((r) => isProjectRole(r.role))
    .map((r) => ({
      project_id: String(r.project_id),
      user_id: String(r.user_id),
      email: String(r.email ?? ""),
      name: String((r.full_name as string | null)?.trim() || r.email || "—"),
      role: r.role as ProjectRole,
      joined_at: String(r.joined_at),
    }));
}

export type SharedWithMe = {
  project: SharedProject;
  role: MemberRole;
  ownerName: string;
  total: number;
  done: number;
  percent: number;
};

/**
 * Sharing at a glance for the projects list and the dashboard:
 *  - `peopleByProject`: owner + members of every project the user is part of (badges, avatars);
 *  - `sharedWithMe`: projects other people shared with the user, with progress.
 */
export const getSharingOverview = cache(async () => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  // RLS: rows of every project the user can see (members of their own projects + their memberships).
  const { data: rows, error } = await supabase.from("project_members").select("project_id, user_id, role");
  if (error) console.error("[sharing] members query failed:", error.message);

  const memberRows = rows ?? [];
  const projectIds = [...new Set(memberRows.map((r) => r.project_id as string))];
  const mine = new Map(
    memberRows.filter((r) => r.user_id === user.id && isMemberRole(r.role)).map((r) => [r.project_id as string, r.role as MemberRole]),
  );
  const sharedIds = [...mine.keys()];

  const [people, projectsRes, tasksRes] = await Promise.all([
    getProjectPeople(projectIds),
    sharedIds.length
      ? supabase
          .from("projects")
          .select("id, name, goal, delivery_date, owner_id, created_at")
          .in("id", sharedIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as SharedProject[], error: null }),
    sharedIds.length
      ? supabase.from("tasks").select("project_id, status").in("project_id", sharedIds)
      : Promise.resolve({ data: [] as { project_id: string; status: string }[], error: null }),
  ]);
  if (projectsRes.error) console.error("[sharing] shared projects failed:", projectsRes.error.message);
  if (tasksRes.error) console.error("[sharing] shared tasks failed:", tasksRes.error.message);

  const peopleByProject = new Map<string, Person[]>();
  for (const p of people) peopleByProject.set(p.project_id, [...(peopleByProject.get(p.project_id) ?? []), p]);

  const counts = new Map<string, { total: number; done: number }>();
  for (const task of tasksRes.data ?? []) {
    const c = counts.get(task.project_id as string) ?? { total: 0, done: 0 };
    c.total += 1;
    if (task.status === "done") c.done += 1;
    counts.set(task.project_id as string, c);
  }

  const sharedWithMe: SharedWithMe[] = ((projectsRes.data ?? []) as SharedProject[])
    .filter((p) => p.owner_id !== user.id && mine.has(p.id))
    .map((project) => {
      const { total, done } = counts.get(project.id) ?? { total: 0, done: 0 };
      const owner = peopleByProject.get(project.id)?.find((p) => p.role === "owner");
      return {
        project,
        role: mine.get(project.id)!,
        ownerName: owner?.name ?? "—",
        total,
        done,
        percent: total ? Math.round((done / total) * 100) : 0,
      };
    });

  return { userId: user.id, peopleByProject, sharedWithMe, loadError: Boolean(error) };
});

export type PendingInvite = {
  id: string;
  project_id: string;
  project_name: string;
  role: MemberRole;
  inviter_name: string | null;
  created_at: string;
};

/** Open invites for the signed-in user's (confirmed) email. */
export const getMyInvites = cache(async (): Promise<PendingInvite[]> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_pending_invites");
  if (error) {
    console.error("[sharing] my_pending_invites failed:", error.message);
    return [];
  }
  return ((data ?? []) as PendingInvite[]).filter((i) => isMemberRole(i.role));
});

export type OwnerInvite = { id: string; email: string; role: MemberRole; created_at: string };

/** Pending invites of one project (RLS: owner only). */
export async function getProjectInvites(projectId: string): Promise<OwnerInvite[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_invites")
    .select("id, email, role, created_at")
    .eq("project_id", projectId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) console.error("[sharing] invites query failed:", error.message);
  return ((data ?? []) as OwnerInvite[]).filter((i) => isMemberRole(i.role));
}

export type ChatMessage = { id: string; project_id: string; user_id: string; body: string; created_at: string };

export const CHAT_PAGE = 200;

/** The latest messages of a project, oldest first. */
export async function getProjectMessages(projectId: string): Promise<ChatMessage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_messages")
    .select("id, project_id, user_id, body, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(CHAT_PAGE);
  if (error) console.error("[sharing] messages query failed:", error.message);
  return ((data ?? []) as ChatMessage[]).reverse();
}

export type ProjectFile = {
  id: string;
  project_id: string;
  uploaded_by: string | null;
  path: string;
  name: string;
  size: number;
  mime_type: string;
  created_at: string;
};

export async function getProjectFiles(projectId: string): Promise<ProjectFile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_files")
    .select("id, project_id, uploaded_by, path, name, size, mime_type, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) console.error("[sharing] files query failed:", error.message);
  return (data ?? []) as ProjectFile[];
}

export type UnreadChat = { project_id: string; project_name: string; unread: number; last_at: string };

/** Projects with chat messages from others since the user last opened the chat. */
export const getUnreadChats = cache(async (): Promise<UnreadChat[]> => {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_unread_messages");
  if (error) {
    console.error("[sharing] my_unread_messages failed:", error.message);
    return [];
  }
  const rows = (data ?? []) as { project_id: string; unread: number; last_at: string }[];
  if (!rows.length) return [];
  const { data: names } = await supabase
    .from("projects")
    .select("id, name")
    .in("id", rows.map((r) => r.project_id));
  const nameById = new Map((names ?? []).map((p) => [p.id as string, p.name as string]));
  return rows
    .filter((r) => nameById.has(r.project_id))
    .map((r) => ({ ...r, unread: Number(r.unread), project_name: nameById.get(r.project_id)! }));
});
