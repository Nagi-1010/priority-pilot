import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dueGroup,
  listTodos,
  myDaySuggestions,
  openCounts,
  reorderPositions,
  sortTodos,
  stepCounts,
  taskDescription,
  type Todo,
} from "./lists";

const TODAY = "2026-11-26";

let seq = 0;
function todo(over: Partial<Todo> = {}): Todo {
  seq += 1;
  return {
    id: `t${seq}`,
    list_id: null,
    title: `مهمة ${seq}`,
    note: null,
    done: false,
    done_at: null,
    important: false,
    my_day: null,
    due_date: null,
    start_date: null,
    remind_at: null,
    repeat_unit: null,
    repeat_every: 1,
    repeat_days: null,
    position: null,
    repeat_source_id: null,
    created_at: `2026-11-${String(10 + seq).padStart(2, "0")}T08:00:00Z`,
    ...over,
  };
}

test("«يومي» holds only today's picks; yesterday's reset themselves", () => {
  const a = todo({ my_day: TODAY });
  const b = todo({ my_day: "2026-11-25" });
  assert.deepEqual(listTodos([a, b], "myday", TODAY).open.map((t) => t.id), [a.id]);
});

test("manual order: never-dragged newest first, then by position; done ones apart", () => {
  const old = todo();
  const second = todo({ position: 2 });
  const first = todo({ position: 1 });
  const fresh = todo();
  const finished = todo({ done: true, done_at: "2026-11-26T09:00:00Z" });
  const { open, done } = listTodos([old, second, first, fresh, finished], "tasks", TODAY);
  assert.deepEqual(open.map((t) => t.id), [fresh.id, old.id, first.id, second.id]);
  assert.deepEqual(done.map((t) => t.id), [finished.id]);
});

test("sorts: importance, due date (none last), alphabetical, creation", () => {
  const a = todo({ title: "ب", due_date: "2026-12-01" });
  const b = todo({ title: "أ", important: true });
  const c = todo({ title: "ج", due_date: "2026-11-27" });
  const ids = (s: Parameters<typeof sortTodos>[1]) => sortTodos([a, b, c], s, "ar").map((t) => t.id);
  assert.deepEqual(ids("importance"), [b.id, c.id, a.id]);
  assert.deepEqual(ids("due"), [c.id, a.id, b.id]);
  assert.deepEqual(ids("alpha"), [b.id, a.id, c.id]);
  assert.deepEqual(ids("created"), [c.id, b.id, a.id]);
});

test("«الكل» and «المنجزة»", () => {
  const open = todo({ list_id: "L1" });
  const finished = todo({ done: true, done_at: "2026-11-26T09:00:00Z" });
  assert.deepEqual(listTodos([open, finished], "all", TODAY).open.map((t) => t.id), [open.id]);
  const completed = listTodos([open, finished], "completed", TODAY);
  assert.deepEqual([completed.open.length, completed.done[0].id], [0, finished.id]);
});

test("«مخطط» = with a due date, soonest first; custom lists by id", () => {
  const later = todo({ due_date: "2026-12-05", list_id: "L1" });
  const soon = todo({ due_date: "2026-11-27" });
  todo();
  const all = [later, soon, todo()];
  assert.deepEqual(listTodos(all, "planned", TODAY).open.map((t) => t.id), [soon.id, later.id]);
  assert.deepEqual(listTodos(all, "L1", TODAY).open.map((t) => t.id), [later.id]);
  assert.deepEqual(openCounts(all, [{ id: "L1" }], TODAY), {
    myday: 0,
    important: 0,
    planned: 2,
    all: 3,
    completed: 0,
    tasks: 2,
    L1: 1,
  });
});

test("due groups", () => {
  assert.equal(dueGroup("2026-11-20", TODAY), "overdue");
  assert.equal(dueGroup(TODAY, TODAY), "today");
  assert.equal(dueGroup("2026-11-27", TODAY), "tomorrow");
  // TODAY is a Thursday: Saturday is still «هذا الأسبوع», Sunday is «لاحقًا».
  assert.equal(dueGroup("2026-11-28", TODAY), "thisWeek");
  assert.equal(dueGroup("2026-11-29", TODAY), "later");
});

test("«اقتراحات»: overdue, due today, yesterday's «يومي» undone — once each, not already in today", () => {
  const late = todo({ due_date: "2026-11-20", my_day: "2026-11-25" });
  const dueNow = todo({ due_date: TODAY });
  const yesterday = todo({ my_day: "2026-11-25" });
  const alreadyIn = todo({ due_date: TODAY, my_day: TODAY });
  const finished = todo({ due_date: "2026-11-20", done: true });
  const s = myDaySuggestions([late, dueNow, yesterday, alreadyIn, finished], TODAY);
  assert.deepEqual(s.overdue.map((t) => t.id), [late.id]);
  assert.deepEqual(s.dueToday.map((t) => t.id), [dueNow.id]);
  assert.deepEqual(s.fromYesterday.map((t) => t.id), [yesterday.id]);
});

test("reorder gives positions 1…n, ignoring repeated ids", () => {
  assert.deepEqual(reorderPositions(["b", "a", "b"]), [
    { id: "b", position: 1 },
    { id: "a", position: 2 },
  ]);
});

test("steps are counted and copied into the project task", () => {
  const steps = [
    { id: "s1", todo_id: "x", title: "أ", done: true, created_at: "" },
    { id: "s2", todo_id: "x", title: "ب", done: false, created_at: "" },
  ];
  assert.deepEqual(stepCounts(steps).get("x"), { done: 1, total: 2 });
  assert.equal(taskDescription("ملاحظة", steps), "ملاحظة\n\n☑ أ\n☐ ب");
  assert.equal(taskDescription(null, []), null);
});
