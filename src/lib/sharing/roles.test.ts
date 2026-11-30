import assert from "node:assert/strict";
import { test } from "node:test";
import { testTranslator } from "@/i18n/testing";
import {
  can,
  canDelete,
  fileKind,
  formatBytes,
  isStoragePathFor,
  MAX_FILE_BYTES,
  mergeMessages,
  safeNextPath,
  sharingErrorMsg,
  SHARING_ERROR_CODES,
  storagePath,
  validateInvite,
  validateMessage,
  validateUpload,
  type ProjectAction,
  type ProjectRole,
} from "./roles";

const ROLES: (ProjectRole | null)[] = ["owner", "editor", "commenter", "viewer", null];
const ACTIONS: ProjectAction[] = ["view", "comment", "editTasks", "manage"];

test("permission matrix: same as the SQL helpers (view / comment / edit tasks / owner only)", () => {
  const expected: Record<string, ProjectAction[]> = {
    owner: ["view", "comment", "editTasks", "manage"],
    editor: ["view", "comment", "editTasks"],
    commenter: ["view", "comment"],
    viewer: ["view"],
    none: [],
  };
  for (const role of ROLES) {
    for (const action of ACTIONS) {
      const want = expected[role ?? "none"].includes(action);
      assert.equal(can(role, action), want, `${role ?? "none"} → ${action}`);
    }
  }
});

test("someone who is not invited can do nothing", () => {
  for (const action of ACTIONS) {
    assert.equal(can(null, action), false);
    assert.equal(can(undefined, action), false);
  }
});

test("a viewer cannot write; a commenter cannot edit tasks; only the owner manages", () => {
  assert.equal(can("viewer", "comment"), false);
  assert.equal(can("viewer", "editTasks"), false);
  assert.equal(can("commenter", "editTasks"), false);
  assert.equal(can("editor", "manage"), false);
  assert.equal(can("commenter", "manage"), false);
});

test("deleting messages and files: author or owner", () => {
  const me = "u1";
  const other = "u2";
  assert.equal(canDelete("message", "owner", other, me), true);
  assert.equal(canDelete("file", "owner", null, me), true);
  assert.equal(canDelete("message", "viewer", me, me), true); // a viewer can't write, but old messages stay theirs
  assert.equal(canDelete("message", "commenter", other, me), false);
  assert.equal(canDelete("file", "commenter", me, me), true);
  assert.equal(canDelete("file", "viewer", me, me), false); // downgraded to viewer: can't touch files
  assert.equal(canDelete("file", "editor", other, me), false);
  assert.equal(canDelete("message", null, me, me), false); // removed from the project
});

test("invite: own email and existing members are refused with a clear message (both languages)", () => {
  const base = { role: "editor", ownEmail: "Mohammed@Example.com", memberEmails: ["sara@example.com"] };
  assert.deepEqual(validateInvite({ ...base, email: "  mohammed@example.COM " }).email?.key, "sharing.errors.invite_self");
  assert.deepEqual(validateInvite({ ...base, email: "SARA@example.com" }).email?.key, "sharing.errors.invite_already_member");
  assert.deepEqual(validateInvite({ ...base, email: "new+test@example.com" }), {});
  assert.equal(validateInvite({ ...base, email: "" }).email?.key, "validation.emailRequired");
  assert.equal(validateInvite({ ...base, email: "not-an-email" }).email?.key, "validation.emailInvalid");
  assert.equal(validateInvite({ ...base, email: "a@b.co", role: "owner" }).role?.key, "sharing.errors.invite_bad_role");

  for (const lang of ["ar", "en"] as const) {
    const t = testTranslator(lang);
    for (const key of ["sharing.errors.invite_self", "sharing.errors.invite_already_member"] as const) {
      const text = t(key);
      assert.ok(text.length > 10 && !text.includes("sharing."), `${lang}: ${key}`);
    }
  }
});

test("database error codes become messages; anything else falls back", () => {
  const fallback = { key: "actions.noPermission" as const };
  assert.equal(sharingErrorMsg({ message: "invite_self" }, fallback).key, "sharing.errors.invite_self");
  assert.equal(sharingErrorMsg({ message: "invite_not_found" }, fallback).key, "sharing.errors.invite_not_found");
  assert.equal(sharingErrorMsg({ message: "duplicate key value" }, fallback), fallback);
  assert.equal(sharingErrorMsg(null, fallback), fallback);
  // Every code has a translation in both languages.
  for (const lang of ["ar", "en"] as const) {
    const t = testTranslator(lang);
    for (const code of SHARING_ERROR_CODES) {
      assert.notEqual(t(`sharing.errors.${code}`), `sharing.errors.${code}`, `${lang}: ${code}`);
    }
  }
});

test("after sign-in we only go to our own dashboard pages", () => {
  assert.equal(safeNextPath("/dashboard/projects/invite?invite=abc"), "/dashboard/projects/invite?invite=abc");
  assert.equal(safeNextPath("/dashboard"), "/dashboard");
  for (const bad of ["//evil.com", "https://evil.com/dashboard", "/dashboardevil", "/\\evil.com", "/login", "", null, "/dashboard\\..\\x"]) {
    assert.equal(safeNextPath(bad), null, String(bad));
  }
});

test("uploads: 10 MB, allowed types only, no SVG", () => {
  const ok = { name: "خطة.pdf", size: 1000, type: "application/pdf" };
  assert.equal(validateUpload(ok), undefined);
  assert.equal(validateUpload({ ...ok, size: MAX_FILE_BYTES }), undefined);
  assert.equal(validateUpload({ ...ok, size: MAX_FILE_BYTES + 1 })?.key, "sharing.files.errors.tooBig");
  assert.equal(validateUpload({ ...ok, size: 0 })?.key, "sharing.files.errors.empty");
  assert.equal(validateUpload({ ...ok, name: "x.svg", type: "image/svg+xml" })?.key, "sharing.files.errors.type");
  assert.equal(validateUpload({ ...ok, name: "x.exe", type: "application/x-msdownload" })?.key, "sharing.files.errors.type");
});

test("storage keys live under the project folder and keep only a safe extension", () => {
  const project = "11111111-2222-3333-4444-555555555555";
  const id = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  assert.equal(storagePath(project, id, "تقرير المرحلة.PDF"), `${project}/${id}.pdf`);
  assert.equal(storagePath(project, id, "بدون امتداد"), `${project}/${id}`);
  assert.equal(isStoragePathFor(project, `${project}/${id}.pdf`), true);
  assert.equal(isStoragePathFor(project, `${project}/../other/${id}.pdf`), false);
  assert.equal(isStoragePathFor(project, `99999999-2222-3333-4444-555555555555/${id}.pdf`), false);
});

test("file kinds and sizes", () => {
  assert.equal(fileKind("image/png"), "image");
  assert.equal(fileKind("application/pdf"), "pdf");
  assert.equal(fileKind("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"), "sheet");
  assert.equal(fileKind("application/vnd.ms-powerpoint"), "slides");
  assert.equal(fileKind("application/msword"), "doc");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2 KB");
  assert.equal(formatBytes(3.4 * 1024 * 1024), "3.4 MB");
});

test("chat: message length, and merging without duplicates in time order", () => {
  assert.equal(validateMessage("   ")?.key, "sharing.chat.errors.empty");
  assert.equal(validateMessage("x".repeat(2001))?.key, "sharing.chat.errors.long");
  assert.equal(validateMessage("مرحبًا"), undefined);

  const a = { id: "a", created_at: "2026-11-30T10:00:00Z" };
  const b = { id: "b", created_at: "2026-11-30T10:01:00Z" };
  const c = { id: "c", created_at: "2026-11-30T09:59:00Z" };
  assert.deepEqual(mergeMessages([a, b], [b, c]).map((m) => m.id), ["c", "a", "b"]);
});
