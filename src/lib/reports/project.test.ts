import assert from "node:assert/strict";
import { test } from "node:test";
import type { DashboardTask } from "@/lib/dashboard/types";
import { isComplete, projectReport, projectStats } from "./project";

const TODAY = "2026-11-26";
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
    project_id: "P",
    assignee_name: null,
    blocks_others: false,
    updated_at: "2026-11-10T08:00:00Z",
    priority_score: null,
    ai_reason: null,
    ...over,
  };
}

test("project report numbers come from the project's tasks only", () => {
  const tasks = [
    task({ status: "done" }),
    task({ due_date: "2026-11-20", impact: 5 }), // overdue
    task({ due_date: "2026-12-20" }),
    task({ project_id: "other", due_date: "2026-11-01" }),
  ];
  const r = projectReport("P", "2026-12-06", tasks, [], TODAY);
  assert.equal(r.total, 3);
  assert.equal(r.percent, 33);
  assert.equal(r.overdue, 1);
  assert.equal(r.daysLeft, 10);
  assert.equal(r.open[0].due_date, "2026-11-20"); // highest priority first
  assert.deepEqual(projectStats(r, 2), {
    total: 3, done: 1, percent: 33, overdue: 1, critical: r.critical, blocked: 0, conflicts: 2, daysLeft: 10,
  });
  assert.equal(isComplete(r), false);
});

test("a project is complete only when it has tasks and all are done", () => {
  assert.equal(isComplete(projectReport("P", null, [task({ status: "done" })], [], TODAY)), true);
  assert.equal(isComplete(projectReport("P", null, [], [], TODAY)), false);
});
