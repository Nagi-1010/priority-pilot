"use server";

import { refresh } from "next/cache";
import { msg, type Msg } from "@/i18n/translate";
import { getCurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/tasks/validation";
import {
  getProjectAccess,
  getProjectPeople,
  PROJECT_FILES_BUCKET,
  type ChatMessage,
  type ProjectFile,
} from "@/lib/sharing/queries";
import {
  can,
  isMemberRole,
  isStoragePathFor,
  normalizeEmail,
  sharingErrorMsg,
  validateInvite,
  validateMessage,
  validateUpload,
} from "@/lib/sharing/roles";

/**
 * Sharing Server Actions. The database is the real guard (RLS + the functions in the 08.3
 * migration); the checks here only give a clear message early. Errors are `Msg` (translated by
 * the client).
 */

export type SharingResult = { error?: Msg };

const NO_PERMISSION = msg("actions.noPermission");
const NOT_FOUND = msg("actions.projectNotFound");

function logged(error: { code?: string; message: string }, fallback: Msg): Msg {
  console.error("[sharing-actions]", error.code, error.message);
  if (error.code === "42501") return NO_PERMISSION;
  return sharingErrorMsg(error, fallback);
}

// ── Invites (owner) ─────────────────────────────────────────────────────────

export type InviteState = {
  error?: Msg;
  fieldErrors?: { email?: Msg; role?: Msg };
  /** Set on success (changes every time) with the new invite, so the client can offer its link. */
  invited?: { id: string; email: string; at: number };
};

export async function inviteMember(projectId: string, email: string, role: string): Promise<InviteState> {
  const user = await getCurrentUser();
  if (!isUuid(projectId)) return { error: NOT_FOUND };
  const access = await getProjectAccess(projectId);
  if (!can(access?.role, "manage")) return { error: msg("sharing.errors.invite_not_owner") };

  const people = await getProjectPeople([projectId]);
  const fieldErrors = validateInvite({ email, role, ownEmail: user.email, memberEmails: people.map((p) => p.email) });
  if (fieldErrors.email || fieldErrors.role) return { fieldErrors };

  const supabase = await createClient();
  const clean = normalizeEmail(email);
  const { data, error } = await supabase.rpc("create_project_invite", {
    p_project: projectId,
    p_email: clean,
    p_role: role,
  });
  if (error) {
    const message = logged(error, msg("sharing.errors.inviteFailed"));
    return message.key.startsWith("sharing.errors.invite_") ? { fieldErrors: { email: message } } : { error: message };
  }
  refresh();
  return { invited: { id: String(data), email: clean, at: Date.now() } };
}

export async function cancelInvite(inviteId: string): Promise<SharingResult> {
  await getCurrentUser();
  if (!isUuid(inviteId)) return { error: msg("sharing.errors.invite_not_found") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("project_invites").delete().eq("id", inviteId).select("id");
  if (error) return { error: logged(error, msg("sharing.errors.cancelFailed")) };
  if (!data?.length) return { error: NO_PERMISSION };
  refresh();
  return {};
}

// ── Members (owner; a member may leave) ─────────────────────────────────────

export async function changeMemberRole(projectId: string, userId: string, role: string): Promise<SharingResult> {
  await getCurrentUser();
  if (!isUuid(projectId) || !isUuid(userId)) return { error: NOT_FOUND };
  if (!isMemberRole(role)) return { error: msg("sharing.errors.invite_bad_role") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_members")
    .update({ role })
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .select("user_id");
  if (error) return { error: logged(error, msg("sharing.errors.roleFailed")) };
  if (!data?.length) return { error: NO_PERMISSION };
  refresh();
  return {};
}

export async function removeMember(projectId: string, userId: string): Promise<SharingResult> {
  const user = await getCurrentUser();
  if (!isUuid(projectId) || !isUuid(userId)) return { error: NOT_FOUND };
  const access = await getProjectAccess(projectId);
  // Members leave with leaveProject(); only the owner removes someone else.
  if (userId === user.id || !can(access?.role, "manage")) return { error: NO_PERMISSION };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .select("user_id");
  if (error) return { error: logged(error, msg("sharing.errors.removeFailed")) };
  if (!data?.length) return { error: NO_PERMISSION };
  refresh();
  return {};
}

export async function leaveProject(projectId: string): Promise<SharingResult> {
  const user = await getCurrentUser();
  if (!isUuid(projectId)) return { error: NOT_FOUND };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .select("user_id");
  if (error) return { error: logged(error, msg("sharing.errors.leaveFailed")) };
  if (!data?.length) return { error: NO_PERMISSION };
  refresh();
  return {};
}

// ── Invites (invitee) ───────────────────────────────────────────────────────

/** Same checks as accept_project_invite(): pending + the caller's confirmed email. */
export async function acceptInvite(inviteId: string): Promise<SharingResult & { projectId?: string }> {
  await getCurrentUser();
  if (!isUuid(inviteId)) return { error: msg("sharing.errors.invite_not_found") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_project_invite", { p_invite: inviteId });
  if (error) return { error: logged(error, msg("sharing.errors.respondFailed")) };
  refresh();
  return { projectId: String(data) };
}

export async function declineInvite(inviteId: string): Promise<SharingResult> {
  await getCurrentUser();
  if (!isUuid(inviteId)) return { error: msg("sharing.errors.invite_not_found") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_project_invite", { p_invite: inviteId });
  if (error) return { error: logged(error, msg("sharing.errors.respondFailed")) };
  refresh();
  return {};
}

// ── Chat ────────────────────────────────────────────────────────────────────

export async function sendMessage(projectId: string, body: string): Promise<SharingResult & { message?: ChatMessage }> {
  await getCurrentUser();
  if (!isUuid(projectId)) return { error: NOT_FOUND };
  const text = String(body ?? "").trim();
  const invalid = validateMessage(text);
  if (invalid) return { error: invalid };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_messages")
    .insert({ project_id: projectId, body: text })
    .select("id, project_id, user_id, body, created_at")
    .single();
  if (error) return { error: logged(error, msg("sharing.chat.errors.sendFailed")) };
  return { message: data as ChatMessage };
}

export async function deleteMessage(messageId: string): Promise<SharingResult> {
  await getCurrentUser();
  if (!isUuid(messageId)) return { error: NO_PERMISSION };
  const supabase = await createClient();
  const { data, error } = await supabase.from("project_messages").delete().eq("id", messageId).select("id");
  if (error) return { error: logged(error, msg("sharing.chat.errors.deleteFailed")) };
  if (!data?.length) return { error: NO_PERMISSION };
  return {};
}

/**
 * The chat was opened (or new messages arrived while it is open): clears its «رسائل جديدة» alert.
 * `quiet` skips re-rendering the page (used while the chat stays open).
 */
export async function markChatRead(projectId: string, quiet = false): Promise<SharingResult> {
  const user = await getCurrentUser();
  if (!isUuid(projectId)) return {};
  const supabase = await createClient();
  const { error } = await supabase
    .from("project_reads")
    .upsert({ project_id: projectId, user_id: user.id, last_read_at: new Date().toISOString() });
  if (error) console.error("[sharing-actions] mark read failed:", error.message);
  else if (!quiet) refresh();
  return {};
}

// ── Files ───────────────────────────────────────────────────────────────────

/**
 * Saves a file's details after the browser uploaded it to Storage (uploads go straight to
 * Supabase so 10 MB files don't pass through a Server Action).
 */
export async function registerFile(
  projectId: string,
  file: { path: string; name: string; size: number; type: string },
): Promise<SharingResult & { file?: ProjectFile }> {
  await getCurrentUser();
  if (!isUuid(projectId) || !isStoragePathFor(projectId, String(file?.path ?? ""))) {
    return { error: msg("sharing.files.errors.uploadFailed") };
  }
  const invalid = validateUpload({ name: String(file.name ?? ""), size: Number(file.size), type: String(file.type ?? "") });
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_files")
    .insert({ project_id: projectId, path: file.path, name: file.name.trim(), size: file.size, mime_type: file.type })
    .select("id, project_id, uploaded_by, path, name, size, mime_type, created_at")
    .single();
  if (error) {
    // Don't leave the uploaded bytes behind without a row.
    await supabase.storage.from(PROJECT_FILES_BUCKET).remove([file.path]);
    return { error: logged(error, msg("sharing.files.errors.uploadFailed")) };
  }
  refresh();
  return { file: data as ProjectFile };
}

/** A link valid for 60 seconds: opens images/PDF in the browser, downloads the rest. */
export async function fileLink(fileId: string, download: boolean): Promise<SharingResult & { url?: string }> {
  await getCurrentUser();
  if (!isUuid(fileId)) return { error: msg("sharing.files.errors.openFailed") };
  const supabase = await createClient();
  const { data: file } = await supabase.from("project_files").select("path, name").eq("id", fileId).maybeSingle();
  if (!file) return { error: msg("sharing.files.errors.openFailed") };
  const { data, error } = await supabase.storage
    .from(PROJECT_FILES_BUCKET)
    .createSignedUrl(file.path, 60, download ? { download: file.name } : undefined);
  if (error || !data) return { error: logged(error ?? { message: "no url" }, msg("sharing.files.errors.openFailed")) };
  return { url: data.signedUrl };
}

export async function deleteFile(fileId: string): Promise<SharingResult> {
  await getCurrentUser();
  if (!isUuid(fileId)) return { error: NO_PERMISSION };
  const supabase = await createClient();
  const { data: file } = await supabase.from("project_files").select("path").eq("id", fileId).maybeSingle();
  if (!file) return { error: NO_PERMISSION };

  // Storage first: if the policy refuses, nothing is removed and the row stays.
  const { data: removed, error: storageError } = await supabase.storage.from(PROJECT_FILES_BUCKET).remove([file.path]);
  if (storageError) return { error: logged(storageError, msg("sharing.files.errors.deleteFailed")) };
  if (!removed?.length) return { error: NO_PERMISSION };

  const { error } = await supabase.from("project_files").delete().eq("id", fileId);
  if (error) return { error: logged(error, msg("sharing.files.errors.deleteFailed")) };
  refresh();
  return {};
}
