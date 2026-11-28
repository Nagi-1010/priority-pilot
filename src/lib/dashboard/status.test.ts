import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "./dates";
import { taskStatusGroups } from "./status";
import type { DashboardTask } from "./types";

const TODAY = "2026-11-26"; // Thursday; the week is Sun 22 → Sat 28

let seq = 0;
function task(over: Partial<DashboardTask> = {}): DashboardTask {
  seq += 1;
  return {
    id: `t${seq}`,
    title: `مهمة ${seq}`,
    impact: 3,
    effort: 3,
    status: "todo",
    due_date: null,
    project_id: null,
    assignee_name: null,
    blocks_others: false,
    updated_at: "2026-11-20T08:00:00Z",
    priority_score: null,
    ai_reason: null,
    ...over,
  };
}
const ids = (list: { id: string }[]) => list.map((t) => t.id);

test("overdue and due-today count open tasks only", () => {
  const late = task({ due_date: addDays(TODAY, -1) });
  const lateDone = task({ due_date: addDays(TODAY, -1), status: "done" });
  const due = task({ due_date: TODAY });
  const later = task({ due_date: addDays(TODAY, 2) });
  const g = taskStatusGroups([late, lateDone, due, later], [], TODAY);
  assert.deepEqual(ids(g.overdue), [late.id]);
  assert.deepEqual(ids(g.today), [due.id]);
});

test("critical = open tasks at the critical level (score ≥ 70)", () => {
  const hot = task({ impact: 5, effort: 1, due_date: TODAY }); // 40 + 26 + 15 = 81
  const calm = task({ impact: 2 });
  const hotDone = task({ impact: 5, effort: 1, due_date: TODAY, status: "done" });
  assert.deepEqual(ids(taskStatusGroups([hot, calm, hotDone], [], TODAY).critical), [hot.id]);
});

test("done = finished this week (Riyadh time), most recent first", () => {
  const monday = task({ status: "done", updated_at: "2026-11-23T09:00:00Z" });
  const today = task({ status: "done", updated_at: "2026-11-26T09:00:00Z" });
  const lastWeek = task({ status: "done", updated_at: "2026-11-21T09:00:00Z" }); // Saturday before
  const saturdayNightUtc = task({ status: "done", updated_at: "2026-11-21T22:30:00Z" }); // 01:30 Sunday in Riyadh
  const g = taskStatusGroups([monday, today, lastWeek, saturdayNightUtc], [], TODAY);
  assert.deepEqual(ids(g.done), [today.id, monday.id, saturdayNightUtc.id]);
});
