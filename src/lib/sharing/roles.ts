import { msg, type MessageKey, type Msg } from "@/i18n/translate";

/**
 * Project sharing rules (pure). They mirror the SQL in
 * supabase/migrations/20261202000000_project_sharing.sql, which is what really enforces them:
 * the UI uses these to show only the buttons a role may use.
 */

export const MEMBER_ROLES = ["viewer", "commenter", "editor"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
/** The caller's role in a project; the owner is never a row in project_members. */
export type ProjectRole = "owner" | MemberRole;

export const isMemberRole = (v: unknown): v is MemberRole =>
  typeof v === "string" && (MEMBER_ROLES as readonly string[]).includes(v);
export const isProjectRole = (v: unknown): v is ProjectRole => v === "owner" || isMemberRole(v);

export type ProjectAction =
  /** See the project, its tasks, chat, files and members. */
  | "view"
  /** Write in the chat and upload files. */
  | "comment"
  /** Add, change and delete tasks and their dependencies. */
  | "editTasks"
  /** Edit or delete the project, invite, change roles, remove members. */
  | "manage";

const ALLOWED: Record<ProjectAction, readonly ProjectRole[]> = {
  view: ["owner", "editor", "commenter", "viewer"],
  comment: ["owner", "editor", "commenter"],
  editTasks: ["owner", "editor"],
  manage: ["owner"],
};

export function can(role: ProjectRole | null | undefined, action: ProjectAction): boolean {
  return role != null && ALLOWED[action].includes(role);
}

/**
 * The project owner may delete any message or file. Otherwise only the author may: a message while
 * they can still see the project, a file while they can still upload (same as the SQL policies).
 */
export function canDelete(
  kind: "message" | "file",
  role: ProjectRole | null | undefined,
  authorId: string | null,
  userId: string,
) {
  if (role === "owner") return true;
  if (!authorId || authorId !== userId) return false;
  return can(role, kind === "message" ? "view" : "comment");
}

export const ROLE_LABELS: Record<ProjectRole, MessageKey> = {
  owner: "sharing.roles.owner",
  editor: "sharing.roles.editor",
  commenter: "sharing.roles.commenter",
  viewer: "sharing.roles.viewer",
};

export const ROLE_HINTS: Record<MemberRole, MessageKey> = {
  editor: "sharing.roleHints.editor",
  commenter: "sharing.roleHints.commenter",
  viewer: "sharing.roleHints.viewer",
};

// ── Invites ──────────────────────────────────────────────────────────────────

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/**
 * Checks the owner can do before calling the database (which checks the same things again).
 * `memberEmails` are the emails already in the project, owner included.
 */
export function validateInvite(input: {
  email: string;
  role: string;
  ownEmail: string;
  memberEmails: string[];
}): { email?: Msg; role?: Msg } {
  const email = normalizeEmail(input.email);
  const errors: { email?: Msg; role?: Msg } = {};
  if (!email) errors.email = msg("validation.emailRequired");
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = msg("validation.emailInvalid");
  else if (email === normalizeEmail(input.ownEmail)) errors.email = msg("sharing.errors.invite_self");
  else if (input.memberEmails.some((m) => normalizeEmail(m) === email)) errors.email = msg("sharing.errors.invite_already_member");
  if (!isMemberRole(input.role)) errors.role = msg("sharing.errors.invite_bad_role");
  return errors;
}

/** Error codes raised by the sharing functions in the migration. */
export const SHARING_ERROR_CODES = [
  "not_authenticated",
  "invite_not_owner",
  "invite_bad_role",
  "invite_bad_email",
  "invite_self",
  "invite_already_member",
  "invite_already_pending",
  "invite_limit",
  "invite_unconfirmed",
  "invite_not_found",
  "task_owner_change",
] as const;
export type SharingErrorCode = (typeof SHARING_ERROR_CODES)[number];

/** Turns a database error from a sharing function into a translated message. */
export function sharingErrorMsg(error: { message?: string } | null | undefined, fallback: Msg): Msg {
  const code = error?.message?.trim();
  return (SHARING_ERROR_CODES as readonly string[]).includes(code ?? "")
    ? msg(`sharing.errors.${code as SharingErrorCode}`)
    : fallback;
}

export const PROJECT_TABS = ["tasks", "chat", "files", "members"] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number];
export const isProjectTab = (v: unknown): v is ProjectTab =>
  typeof v === "string" && (PROJECT_TABS as readonly string[]).includes(v);

/** The project page (search params, not a dynamic segment: see CLAUDE.md). */
export function projectHref(projectId: string, tab: ProjectTab = "tasks") {
  return `/dashboard/projects/view?project=${projectId}${tab === "tasks" ? "" : `&tab=${tab}`}`;
}

/** The page an invite link opens (sign-in is asked first by the proxy). */
export function inviteLinkPath(inviteId: string) {
  return `/dashboard/projects/invite?invite=${inviteId}`;
}

/** Short-lived cookie set by the proxy: the page to open after signing in. */
export const NEXT_COOKIE = "after_login";

/**
 * Where to go after signing in: only our own dashboard pages, never another site
 * ("//evil.com", "/\\evil.com", "https://…").
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || value.length > 300) return null;
  if (!value.startsWith("/dashboard")) return null;
  if (value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return null;
  const rest = value.slice("/dashboard".length);
  if (rest && !/^[/?#]/.test(rest)) return null;
  return value;
}

// ── Files ────────────────────────────────────────────────────────────────────

/** Private Storage bucket made by the 08.3 migration; keys are "<project_id>/<uuid>.<ext>". */
export const PROJECT_FILES_BUCKET = "project-files";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Same list as the bucket's allowed_mime_types (no SVG: it can carry scripts). */
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
] as const;

/** For the file picker's `accept` attribute. */
export const FILE_ACCEPT = [
  ...ALLOWED_FILE_TYPES,
  ".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv",
].join(",");

export function validateUpload(file: { name: string; size: number; type: string }): Msg | undefined {
  if (!file.name.trim() || file.size <= 0) return msg("sharing.files.errors.empty");
  // Isolated left-to-right so "10 MB" never flips inside an Arabic sentence.
  if (file.size > MAX_FILE_BYTES) return msg("sharing.files.errors.tooBig", { size: "⁦10 MB⁩" });
  if (!(ALLOWED_FILE_TYPES as readonly string[]).includes(file.type)) return msg("sharing.files.errors.type");
  if (file.name.length > 255) return msg("sharing.files.errors.name");
  return undefined;
}

/**
 * Storage key: "<project>/<random>-<safe name>". Storage keys allow only a safe ASCII set, so the
 * shown name (Arabic included) is kept in project_files.name and the key keeps only the extension.
 */
export function storagePath(projectId: string, randomId: string, fileName: string) {
  const ext = /\.([a-z0-9]{1,8})$/i.exec(fileName)?.[1]?.toLowerCase();
  return `${projectId}/${randomId}${ext ? `.${ext}` : ""}`;
}

export function isStoragePathFor(projectId: string, path: string) {
  return new RegExp(`^${projectId}/[0-9a-f-]{36}(\\.[a-z0-9]{1,8})?$`).test(path);
}

export type FileKind = "image" | "pdf" | "doc" | "sheet" | "slides" | "text";

export function fileKind(mime: string): FileKind {
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf") return "pdf";
  if (mime.includes("word")) return "doc";
  if (mime.includes("excel") || mime.includes("spreadsheet") || mime === "text/csv") return "sheet";
  if (mime.includes("powerpoint") || mime.includes("presentation")) return "slides";
  return "text";
}

/** Images and PDFs open in the browser; the rest download. */
export const isPreviewable = (mime: string) => fileKind(mime) === "image" || fileKind(mime) === "pdf";

/** "820 KB", "3.4 MB" (Latin digits in both languages, like the rest of the app). */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Chat ─────────────────────────────────────────────────────────────────────

export const MAX_MESSAGE_LENGTH = 2000;

export function validateMessage(body: string): Msg | undefined {
  const text = body.trim();
  if (!text) return msg("sharing.chat.errors.empty");
  if (text.length > MAX_MESSAGE_LENGTH) return msg("sharing.chat.errors.long", { max: MAX_MESSAGE_LENGTH });
  return undefined;
}

/** Messages in time order, without duplicates (a message can arrive from the action and from Realtime). */
export function mergeMessages<T extends { id: string; created_at: string }>(current: T[], incoming: T[]): T[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) =>
    a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1,
  );
}
