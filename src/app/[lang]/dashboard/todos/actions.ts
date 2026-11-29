"use server";

import { refresh } from "next/cache";
import { msg, type Msg } from "@/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import { isUuid } from "@/lib/tasks/validation";
import { isSmartList, taskDescription } from "@/lib/todos/lists";

type Result = { error?: Msg };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const clean = (v: string, max: number) => v.trim().replace(/\s+/g, " ").slice(0, max);

function fail(error: { code?: string; message: string }): Result {
  console.error("[todos]", error.code, error.message);
  return { error: msg(error.code === "42501" ? "actions.noPermission" : "todos.errors.saveFailed") };
}

async function done(error: { code?: string; message: string } | null): Promise<Result> {
  if (error) return fail(error);
  refresh();
  return {};
}

// ── To-dos ──────────────────────────────────────────────────────────────────

/** Quick add (one line + Enter) into the list being viewed; smart lists pre-fill their property. */
export async function addTodo(listKey: string, rawTitle: string): Promise<Result> {
  await getCurrentUser();
  const title = clean(rawTitle, 200);
  if (!title) return { error: msg("todos.errors.titleRequired") };
  if (!isSmartList(listKey) && !isUuid(listKey)) return { error: msg("todos.errors.listNotFound") };
  const today = todayISO();
  const row = {
    title,
    list_id: isUuid(listKey) ? listKey : null,
    my_day: listKey === "myday" ? today : null,
    important: listKey === "important",
    due_date: listKey === "planned" ? today : null,
  };
  const supabase = await createClient();
  const { error } = await supabase.from("todos").insert(row);
  return done(error);
}

export type TodoPatch = {
  title?: string;
  note?: string;
  done?: boolean;
  important?: boolean;
  myDay?: boolean;
  dueDate?: string | null;
  listId?: string | null;
};

export async function updateTodo(id: string, patch: TodoPatch): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.notFound") };
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) {
    const title = clean(patch.title, 200);
    if (!title) return { error: msg("todos.errors.titleRequired") };
    row.title = title;
  }
  if (patch.note !== undefined) row.note = patch.note.trim().slice(0, 2000) || null;
  if (patch.done !== undefined) {
    row.done = patch.done;
    row.done_at = patch.done ? new Date().toISOString() : null;
  }
  if (patch.important !== undefined) row.important = patch.important;
  if (patch.myDay !== undefined) row.my_day = patch.myDay ? todayISO() : null;
  if (patch.dueDate !== undefined) {
    if (patch.dueDate !== null && !DATE.test(patch.dueDate)) return { error: msg("validation.dueDateInvalid") };
    row.due_date = patch.dueDate;
  }
  if (patch.listId !== undefined) {
    if (patch.listId !== null && !isUuid(patch.listId)) return { error: msg("todos.errors.listNotFound") };
    row.list_id = patch.listId;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("todos").update(row).eq("id", id).select("id");
  if (!error && !data?.length) return { error: msg("todos.errors.notFound") };
  return done(error);
}

export async function deleteTodo(id: string): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.notFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todos").delete().eq("id", id);
  return done(error);
}

// ── Steps ───────────────────────────────────────────────────────────────────

export async function addStep(todoId: string, rawTitle: string): Promise<Result> {
  await getCurrentUser();
  const title = clean(rawTitle, 200);
  if (!title) return { error: msg("todos.errors.titleRequired") };
  if (!isUuid(todoId)) return { error: msg("todos.errors.notFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todo_steps").insert({ todo_id: todoId, title });
  return done(error);
}

export async function setStepDone(id: string, isDone: boolean): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.notFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todo_steps").update({ done: isDone }).eq("id", id);
  return done(error);
}

export async function deleteStep(id: string): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.notFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todo_steps").delete().eq("id", id);
  return done(error);
}

// ── Lists ───────────────────────────────────────────────────────────────────

export async function createList(rawName: string): Promise<Result & { id?: string }> {
  await getCurrentUser();
  const name = clean(rawName, 60);
  if (!name) return { error: msg("todos.errors.nameRequired") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("todo_lists").insert({ name }).select("id").single();
  if (error) return fail(error);
  refresh();
  return { id: data.id as string };
}

export async function renameList(id: string, rawName: string): Promise<Result> {
  await getCurrentUser();
  const name = clean(rawName, 60);
  if (!name) return { error: msg("todos.errors.nameRequired") };
  if (!isUuid(id)) return { error: msg("todos.errors.listNotFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todo_lists").update({ name }).eq("id", id);
  return done(error);
}

/** Deletes the list and its to-dos (the dialog says so). */
export async function deleteList(id: string): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.listNotFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("todo_lists").delete().eq("id", id);
  return done(error);
}

// ── «انقلها إلى مشروع» ──────────────────────────────────────────────────────

/**
 * Turns a personal to-do into a full project task (impact + effort) so it enters the priority
 * ranking; the to-do is removed once the task exists.
 */
export async function moveTodoToProject(
  todoId: string,
  projectId: string,
  impact: number,
  effort: number,
): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(todoId)) return { error: msg("todos.errors.notFound") };
  if (!isUuid(projectId)) return { error: msg("todos.errors.projectRequired") };
  if (![impact, effort].every((n) => Number.isInteger(n) && n >= 1 && n <= 5)) {
    return { error: msg("todos.errors.saveFailed") };
  }
  const supabase = await createClient();
  const [todoRes, stepsRes] = await Promise.all([
    supabase.from("todos").select("title, note, due_date, done").eq("id", todoId).maybeSingle(),
    supabase.from("todo_steps").select("title, done").eq("todo_id", todoId).order("created_at"),
  ]);
  if (todoRes.error) return fail(todoRes.error);
  if (!todoRes.data) return { error: msg("todos.errors.notFound") };
  const todo = todoRes.data;

  const { error } = await supabase.from("tasks").insert({
    title: todo.title,
    description: taskDescription(todo.note, stepsRes.data ?? []),
    project_id: projectId,
    impact,
    effort,
    due_date: todo.due_date,
    status: todo.done ? "done" : "todo",
  });
  if (error) return fail(error);

  const { error: delError } = await supabase.from("todos").delete().eq("id", todoId);
  if (delError) console.error("[todos] moved but not removed:", delError.message);
  refresh();
  return {};
}
