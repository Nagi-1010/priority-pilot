import assert from "node:assert/strict";
import { test } from "node:test";
import { withPriority, type DependencyRow } from "@/lib/priority/score";
import { addDays } from "./dates";
import { planToday } from "./today";
import type { DashboardTask } from "./types";

const TODAY = "2026-11-26";

let seq = 0;
function task(over: Partial<DashboardTask> = {}): DashboardTask {
  seq += 1;
  return {
    id: `t${seq}`,
    title: `مهمة ${seq}`,
    impact: 3,
    effort: 1,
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

function plan(tasks: DashboardTask[], deps: DependencyRow[] = []) {
  const open = withPriority(tasks, deps, TODAY).filter((t) => t.status !== "done");
  return planToday(open, tasks, deps, TODAY);
}

test("overdue first, then due today, then the best ready tasks that fit in 6 hours", () => {
  const late = task({ due_date: addDays(TODAY, -2), effort: 2 }); // 2 h
  const due = task({ due_date: TODAY, effort: 1 }); // 1 h
  const big = task({ impact: 5, due_date: addDays(TODAY, 3), effort: 4 }); // 6 h → doesn't fit
  const small = task({ impact: 4, due_date: addDays(TODAY, 3), effort: 3 }); // 4 h → 3 + 4 = 7 > 6, skipped
  const tiny = task({ impact: 2, effort: 2 }); // 2 h → fits (3 + 2 = 5)
  const p = plan([late, due, big, small, tiny]);
  assert.deepEqual(
    p.items.map((i) => [i.task.id, i.reason]),
    [
      [late.id, "overdue"],
      [due.id, "today"],
      [tiny.id, "next"],
    ],
  );
  assert.equal(p.hours, 5);
  assert.equal(p.capacity, 6);
});

test("must-do tasks stay in the plan even past capacity", () => {
  const a = task({ due_date: addDays(TODAY, -1), effort: 4 });
  const b = task({ due_date: TODAY, effort: 4 });
  const p = plan([a, b, task({ effort: 1 })]);
  assert.deepEqual(p.items.map((i) => i.reason), ["overdue", "today"]);
  assert.equal(p.hours, 12);
});

test("blocked tasks due soon are listed as waiting, with their open prerequisites", () => {
  const pre = task({ title: "المتطلب", due_date: addDays(TODAY, 5) });
  const blocked = task({ due_date: addDays(TODAY, 1) });
  const deps = [{ task_id: blocked.id, depends_on_task_id: pre.id }];
  const p = plan([pre, blocked], deps);
  assert.ok(!p.items.some((i) => i.task.id === blocked.id));
  assert.equal(p.waiting.length, 1);
  assert.deepEqual(p.waiting[0].waitsOn, [{ id: pre.id, title: "المتطلب" }]);
});

test("counts tasks done today in Riyadh time", () => {
  const p = plan([
    task({ status: "done", updated_at: "2026-11-25T22:30:00Z" }), // 01:30 on the 26th in Riyadh
    task({ status: "done", updated_at: "2026-11-25T20:00:00Z" }), // 23:00 on the 25th
  ]);
  assert.equal(p.doneToday, 1);
  assert.equal(p.items.length, 0);
});

test("hours label uses the right plural form in both languages", async () => {
  const { hoursLabel } = await import("@/lib/priority/conflicts");
  const { testTranslator } = await import("@/i18n/testing");
  const ar = testTranslator("ar");
  const en = testTranslator("en");
  assert.deepEqual([1, 2, 6, 12].map((n) => ar(hoursLabel(n))), ["ساعة واحدة", "ساعتان", "6 ساعات", "12 ساعة"]);
  assert.deepEqual([1, 6].map((n) => en(hoursLabel(n))), ["1 hour", "6 hours"]);
});
