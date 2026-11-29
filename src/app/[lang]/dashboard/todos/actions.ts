"use server";

import { refresh } from "next/cache";
import { msg, type Msg } from "@/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import { isUuid } from "@/lib/tasks/validation";
import { isSmartList, LIST_COLORS, reorderPositions, taskDescription, type ListColor } from "@/lib/todos/lists";
import { nextRepeatDates, REPEAT_UNITS, type Repeat, type RepeatingTodo } from "@/lib/todos/recurrence";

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

/** Dates and repeat a to-do may carry (quick add chips, detail panel). */
export type TodoSchedule = {
  dueDate?: string | null;
  startDate?: string | null;
  /** ISO instant. */
  remindAt?: string | null;
  repeat?: Repeat | null;
};

/** Validates a schedule into DB columns, or returns the error. */
function scheduleRow(s: TodoSchedule): { row: Record<string, unknown> } | { error: Msg } {
  const row: Record<string, unknown> = {};
  for (const [k, col] of [
    ["dueDate", "due_date"],
    ["startDate", "start_date"],
  ] as const) {
    const v = s[k];
    if (v === undefined) continue;
    if (v !== null && !DATE.test(v)) return { error: msg("validation.dueDateInvalid") };
    row[col] = v;
  }
  if (s.remindAt !== undefined) {
    if (s.remindAt !== null && Number.isNaN(Date.parse(s.remindAt))) return { error: msg("todos.errors.saveFailed") };
    row.remind_at = s.remindAt === null ? null : new Date(s.remindAt).toISOString();
  }
  if (s.repeat !== undefined) {
    const r = s.repeat;
    if (r === null) {
      Object.assign(row, { repeat_unit: null, repeat_every: 1, repeat_days: null });
    } else {
      const days = r.unit === "week" && r.days?.length ? [...new Set(r.days)].sort((a, b) => a - b) : null;
      const ok =
        REPEAT_UNITS.includes(r.unit) &&
        Number.isInteger(r.every) &&
        r.every >= 1 &&
        r.every <= 99 &&
        (days ?? []).every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
      if (!ok) return { error: msg("todos.errors.saveFailed") };
      Object.assign(row, { repeat_unit: r.unit, repeat_every: r.every, repeat_days: days });
    }
  }
  return { row };
}

/**
 * Quick add (one line + Enter) into the list being viewed; smart lists pre-fill their property
 * («يومي» → today's list, «مهم» → starred, «مخطط» → due today unless a date was picked).
 * `listId` (from the list chip) overrides the list of the view. A repeat without a due date
 * starts today.
 */
export async function addTodo(
  listKey: string,
  rawTitle: string,
  opts: TodoSchedule & { listId?: string | null } = {},
): Promise<Result> {
  await getCurrentUser();
  const title = clean(rawTitle, 200);
  if (!title) return { error: msg("todos.errors.titleRequired") };
  if (!isSmartList(listKey) && !isUuid(listKey)) return { error: msg("todos.errors.listNotFound") };
  if (opts.listId && !isUuid(opts.listId)) return { error: msg("todos.errors.listNotFound") };
  const sched = scheduleRow(opts);
  if ("error" in sched) return sched;
  const today = todayISO();
  const row: Record<string, unknown> = {
    title,
    list_id: opts.listId !== undefined ? opts.listId : isUuid(listKey) ? listKey : null,
    my_day: listKey === "myday" ? today : null,
    important: listKey === "important",
    due_date: listKey === "planned" ? today : null,
    ...sched.row,
  };
  if (row.repeat_unit && !row.due_date) row.due_date = today;
  const supabase = await createClient();
  const { error } = await supabase.from("todos").insert(row);
  return done(error);
}

export type TodoPatch = TodoSchedule & {
  title?: string;
  note?: string;
  done?: boolean;
  important?: boolean;
  myDay?: boolean;
  listId?: string | null;
};

const REPEAT_COLUMNS =
  "id, title, note, list_id, important, done, due_date, start_date, remind_at, repeat_unit, repeat_every, repeat_days";

/**
 * Marks a to-do done / not done. Only the click that really flips it gets rows back
 * (`.eq("done", !isDone)`), so a double click does nothing the second time; a repeating to-do
 * then gets its next one, unless that already exists (done → undo → done). The unique
 * (user_id, repeat_source_id) index stops a race between two tabs.
 */
async function setDone(id: string, isDone: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data: before, error: readError } = await supabase.from("todos").select(REPEAT_COLUMNS).eq("id", id).maybeSingle();
  if (readError) return fail(readError);
  if (!before) return { error: msg("todos.errors.notFound") };

  const { data: flipped, error } = await supabase
    .from("todos")
    .update({ done: isDone, done_at: isDone ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("done", !isDone)
    .select("id");
  if (error) return fail(error);
  if (!flipped?.length || !isDone || !before.repeat_unit) return done(null);

  const { data: follower } = await supabase.from("todos").select("id").eq("repeat_source_id", id).limit(1);
  const next = nextRepeatDates(before as RepeatingTodo, todayISO(), Boolean(follower?.length));
  if (next) {
    const { data: created, error: insertError } = await supabase
      .from("todos")
      .insert({
        title: before.title,
        note: before.note,
        list_id: before.list_id,
        important: before.important,
        repeat_unit: before.repeat_unit,
        repeat_every: before.repeat_every,
        repeat_days: before.repeat_days,
        repeat_source_id: id,
        ...next,
      })
      .select("id")
      .single();
    if (insertError && insertError.code !== "23505") console.error("[todos] next repeat failed:", insertError.message);
    if (created) {
      // Same steps, not done yet.
      const { data: steps } = await supabase.from("todo_steps").select("title").eq("todo_id", id).order("created_at");
      if (steps?.length) {
        const { error: stepsError } = await supabase
          .from("todo_steps")
          .insert(steps.map((s) => ({ todo_id: created.id, title: s.title })));
        if (stepsError) console.error("[todos] repeat steps failed:", stepsError.message);
      }
    }
  }
  return done(null);
}

export async function updateTodo(id: string, patch: TodoPatch): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.notFound") };
  const { done: isDone, ...rest } = patch;
  const sched = scheduleRow(rest);
  if ("error" in sched) return sched;
  const row: Record<string, unknown> = { ...sched.row };
  if (rest.title !== undefined) {
    const title = clean(rest.title, 200);
    if (!title) return { error: msg("todos.errors.titleRequired") };
    row.title = title;
  }
  if (rest.note !== undefined) row.note = rest.note.trim().slice(0, 2000) || null;
  if (rest.important !== undefined) row.important = rest.important;
  if (rest.myDay !== undefined) row.my_day = rest.myDay ? todayISO() : null;
  if (rest.listId !== undefined) {
    if (rest.listId !== null && !isUuid(rest.listId)) return { error: msg("todos.errors.listNotFound") };
    row.list_id = rest.listId;
  }

  if (Object.keys(row).length) {
    const supabase = await createClient();
    if (row.repeat_unit && row.due_date === undefined) {
      // A repeat needs a due date: today when there is none.
      const { data: cur } = await supabase.from("todos").select("due_date").eq("id", id).maybeSingle();
      if (cur && !cur.due_date) row.due_date = todayISO();
    }
    const { data, error } = await supabase.from("todos").update(row).eq("id", id).select("id");
    if (error) return fail(error);
    if (!data?.length) return { error: msg("todos.errors.notFound") };
  }
  if (isDone !== undefined) return setDone(id, isDone);
  return done(null);
}

/** Drag to reorder: the ids of the list being viewed, in their new order → positions 1…n. */
export async function reorderTodos(ids: string[]): Promise<Result> {
  await getCurrentUser();
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every((id) => typeof id === "string" && isUuid(id))) {
    return { error: msg("todos.errors.saveFailed") };
  }
  const supabase = await createClient();
  const results = await Promise.all(
    reorderPositions(ids).map(({ id, position }) => supabase.from("todos").update({ position }).eq("id", id)),
  );
  return done(results.find((r) => r.error)?.error ?? null);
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

/** A list's colour and icon (emoji, or null for the plain list icon). */
export async function styleList(id: string, style: { color?: ListColor; icon?: string | null }): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("todos.errors.listNotFound") };
  const row: Record<string, unknown> = {};
  if (style.color !== undefined) {
    if (!LIST_COLORS.includes(style.color)) return { error: msg("todos.errors.saveFailed") };
    row.color = style.color;
  }
  if (style.icon !== undefined) {
    const icon = style.icon?.trim() || null;
    if (icon && [...icon].length > 4) return { error: msg("todos.errors.saveFailed") };
    row.icon = icon;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("todo_lists").update(row).eq("id", id);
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

// ── Reminders (polled by the open app) ──────────────────────────────────────

export type UpcomingReminder = { id: string; title: string; remind_at: string };

/** How far back a reminder still rings when the app opens late, and how far ahead timers are set. */
const RING_LATE_MS = 15 * 60_000;
const LOOK_AHEAD_MS = 26 * 3_600_000;

/**
 * Open to-dos whose reminder rings from 15 minutes ago to 26 hours ahead. Signed out → [] (it is
 * polled in the background, so it never redirects).
 */
export async function upcomingReminders(): Promise<UpcomingReminder[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const now = Date.now();
  const { data, error } = await supabase
    .from("todos")
    .select("id, title, remind_at")
    .eq("done", false)
    .gte("remind_at", new Date(now - RING_LATE_MS).toISOString())
    .lte("remind_at", new Date(now + LOOK_AHEAD_MS).toISOString())
    .order("remind_at")
    .limit(50);
  if (error) {
    console.error("[todos] reminders query failed:", error.message);
    return [];
  }
  return (data ?? []) as UpcomingReminder[];
}
