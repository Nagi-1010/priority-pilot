import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "@/lib/dashboard/dates";
import type { DashboardTask } from "@/lib/dashboard/types";
import { parseReportWeek, weeklyReport } from "./weekly";

const TODAY = "2026-11-26"; // Thursday; week = Sun 22 → Sat 28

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
    updated_at: "2026-11-10T08:00:00Z",
    priority_score: null,
    ai_reason: null,
    ...over,
  };
}

test("the week runs Sunday → Saturday around today", () => {
  const r = weeklyReport([], [], TODAY);
  assert.equal(r.start, "2026-11-22");
  assert.equal(r.end, "2026-11-28");
  assert.equal(r.dueThisWeek.percent, null);
});

test("done, overdue and critical come from real tasks; completion counts tasks due this week", () => {
  const doneDue = task({ status: "done", due_date: addDays(TODAY, -1), updated_at: "2026-11-24T10:00:00Z" });
  const openDue = task({ due_date: addDays(TODAY, 1) });
  const late = task({ due_date: addDays(TODAY, -10) });
  const hot = task({ impact: 5, effort: 1, due_date: TODAY });
  const doneLastWeek = task({ status: "done", updated_at: "2026-11-18T10:00:00Z" });
  const r = weeklyReport([doneDue, openDue, late, hot, doneLastWeek], [], TODAY);

  assert.deepEqual(r.done.map((t) => t.id), [doneDue.id]);
  assert.deepEqual(r.overdue.map((t) => t.id), [late.id]);
  assert.deepEqual(r.critical.map((t) => t.id), [hot.id]);
  // due this week: doneDue, openDue, hot → 1 of 3 done
  assert.deepEqual(r.dueThisWeek, { total: 3, done: 1, percent: 33 });
  assert.equal(r.openCount, 3);
});

test("last week: done and completion move back 7 days, overdue and critical stay now", () => {
  const doneLastWeek = task({ status: "done", due_date: "2026-11-19", updated_at: "2026-11-18T10:00:00Z" });
  const missedLastWeek = task({ due_date: "2026-11-20" }); // still open → also overdue now
  const doneThisWeek = task({ status: "done", updated_at: "2026-11-24T10:00:00Z" });
  const hot = task({ impact: 5, effort: 1, due_date: TODAY });
  const r = weeklyReport([doneLastWeek, missedLastWeek, doneThisWeek, hot], [], TODAY, "last");

  assert.equal(r.week, "last");
  assert.equal(r.start, "2026-11-15");
  assert.equal(r.end, "2026-11-21");
  assert.deepEqual(r.done.map((t) => t.id), [doneLastWeek.id]);
  assert.deepEqual(r.dueThisWeek, { total: 2, done: 1, percent: 50 });
  assert.deepEqual(r.overdue.map((t) => t.id), [missedLastWeek.id]);
  assert.deepEqual(r.critical.map((t) => t.id), [hot.id]);
});

test("parseReportWeek accepts only 'last'; anything else is this week", () => {
  assert.equal(parseReportWeek("last"), "last");
  assert.equal(parseReportWeek("this"), "this");
  assert.equal(parseReportWeek(["last"]), "this");
  assert.equal(parseReportWeek(undefined), "this");
});
