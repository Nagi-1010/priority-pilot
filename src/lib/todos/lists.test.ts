import assert from "node:assert/strict";
import { test } from "node:test";
import { dueGroup, listTodos, openCounts, stepCounts, taskDescription, type Todo } from "./lists";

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
    created_at: `2026-11-${String(10 + seq).padStart(2, "0")}T08:00:00Z`,
    ...over,
  };
}

test("«يومي» holds only today's picks; yesterday's reset themselves", () => {
  const a = todo({ my_day: TODAY });
  const b = todo({ my_day: "2026-11-25" });
  assert.deepEqual(listTodos([a, b], "myday", TODAY).open.map((t) => t.id), [a.id]);
});

test("starred first, then newest; done ones apart", () => {
  const old = todo();
  const star = todo({ important: true });
  const fresh = todo();
  const finished = todo({ done: true, done_at: "2026-11-26T09:00:00Z" });
  const { open, done } = listTodos([old, star, fresh, finished], "tasks", TODAY);
  assert.deepEqual(open.map((t) => t.id), [star.id, fresh.id, old.id]);
  assert.deepEqual(done.map((t) => t.id), [finished.id]);
});

test("«مخطط» = with a due date, soonest first; custom lists by id", () => {
  const later = todo({ due_date: "2026-12-05", list_id: "L1" });
  const soon = todo({ due_date: "2026-11-27" });
  todo();
  const all = [later, soon, todo()];
  assert.deepEqual(listTodos(all, "planned", TODAY).open.map((t) => t.id), [soon.id, later.id]);
  assert.deepEqual(listTodos(all, "L1", TODAY).open.map((t) => t.id), [later.id]);
  assert.deepEqual(openCounts(all, [{ id: "L1", name: "بيت" }], TODAY), {
    myday: 0,
    important: 0,
    planned: 2,
    tasks: 2,
    L1: 1,
  });
});

test("due groups", () => {
  assert.equal(dueGroup("2026-11-20", TODAY), "overdue");
  assert.equal(dueGroup(TODAY, TODAY), "today");
  assert.equal(dueGroup("2026-11-27", TODAY), "tomorrow");
  assert.equal(dueGroup("2026-12-01", TODAY), "later");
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
