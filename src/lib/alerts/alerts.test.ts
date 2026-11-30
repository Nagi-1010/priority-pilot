import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { testTranslator } from "@/i18n/testing";
import { addDays } from "@/lib/dashboard/dates";
import type { DependencyRow } from "@/lib/priority/score";
import {
  attentionCount,
  computeAlerts,
  groupBySeverity,
  inviteAlerts,
  messageAlerts,
  visibleAlerts,
  type AlertTask,
} from "./alerts";

const TODAY = "2026-11-26";
const ar = testTranslator("ar");
const en = testTranslator("en");

let seq = 0;
function task(over: Partial<AlertTask> = {}): AlertTask {
  seq += 1;
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
    title: `مهمة ${seq}`,
    status: "todo",
    due_date: null,
    impact: 3,
    effort: 1,
    blocks_others: false,
    ...over,
  };
}
const dep = (task: AlertTask, on: AlertTask): DependencyRow => ({ task_id: task.id, depends_on_task_id: on.id });
const types = (tasks: AlertTask[], deps: DependencyRow[] = []) => computeAlerts(tasks, deps, TODAY).map((a) => a.type);

describe("computeAlerts — due dates", () => {
  test("overdue task → one high alert with its key, text in both languages and link", () => {
    const t = task({ title: "مراجعة العقد", due_date: addDays(TODAY, -2) });
    const [a, ...rest] = computeAlerts([t], [], TODAY);
    assert.equal(rest.length, 0);
    assert.equal(a.type, "overdue");
    assert.equal(a.severity, "high");
    assert.equal(a.key, `overdue:${t.id}:2026-11-24`);
    assert.equal(a.date, "2026-11-24");
    assert.match(ar(a.message), /«مراجعة العقد» متأخرة يومين/);
    assert.match(ar(a.message), /24 نوفمبر/);
    assert.equal(en(a.message), "“مراجعة العقد” is overdue by 2 days — it was due November 24.");
    assert.equal(a.href, `/dashboard/tasks?q=${encodeURIComponent("مراجعة العقد")}`);
  });

  test("due today → medium; due in 1–2 days → low; 3 days or no date → nothing", () => {
    const today = task({ due_date: TODAY });
    const tomorrow = task({ due_date: addDays(TODAY, 1) });
    const in2 = task({ due_date: addDays(TODAY, 2) });
    const in3 = task({ due_date: addDays(TODAY, 3) });
    const none = task({ due_date: null });
    const alerts = computeAlerts([in3, none, in2, tomorrow, today], [], TODAY);
    assert.deepEqual(
      alerts.map((a) => [a.type, a.severity, a.task_id]),
      [
        ["due_today", "medium", today.id],
        ["due_soon", "low", tomorrow.id],
        ["due_soon", "low", in2.id],
      ],
    );
    assert.match(ar(alerts[1].message), /مستحقة غدًا/);
    assert.match(en(alerts[1].message), /is due tomorrow/);
  });

  test("done tasks never alert", () => {
    assert.deepEqual(types([task({ status: "done", due_date: addDays(TODAY, -5) }), task({ status: "done", due_date: TODAY })]), []);
  });
});

describe("computeAlerts — blocked by an overdue task", () => {
  test("open task waiting on an overdue prerequisite → medium alert keyed by the blocker's date", () => {
    const blocker = task({ title: "الترحيل", due_date: addDays(TODAY, -1) });
    const waiting = task({ title: "الإطلاق", due_date: addDays(TODAY, 10) });
    const alerts = computeAlerts([blocker, waiting], [dep(waiting, blocker)], TODAY);
    const blocked = alerts.find((a) => a.type === "blocked_by_overdue");
    assert.ok(blocked);
    assert.equal(blocked.severity, "medium");
    assert.equal(blocked.task_id, waiting.id);
    assert.equal(blocked.key, `blocked_by_overdue:${waiting.id}:${addDays(TODAY, -1)}`);
    assert.match(ar(blocked.message), /«الإطلاق» لا يمكن أن تبدأ: تنتظر «الترحيل» \(متأخرة منذ أمس\)/);
  });

  test("no alert when the prerequisite is done, on time, or the waiting task is done", () => {
    const late = task({ due_date: addDays(TODAY, -3) });
    const ontime = task({ due_date: addDays(TODAY, 5) });
    const finished = task({ status: "done", due_date: addDays(TODAY, -3) });
    const a = task();
    const b = task();
    const doneWaiting = task({ status: "done" });
    const list = types([late, ontime, finished, a, b, doneWaiting], [dep(a, ontime), dep(b, finished), dep(doneWaiting, late)]);
    assert.ok(!list.includes("blocked_by_overdue"));
  });

  test("several overdue prerequisites → one alert naming the earliest", () => {
    const older = task({ title: "أقدم", due_date: addDays(TODAY, -4) });
    const newer = task({ title: "أحدث", due_date: addDays(TODAY, -1) });
    const waiting = task();
    const alerts = computeAlerts([newer, older, waiting], [dep(waiting, newer), dep(waiting, older)], TODAY);
    const blocked = alerts.filter((a) => a.type === "blocked_by_overdue");
    assert.equal(blocked.length, 1);
    assert.equal(blocked[0].date, older.due_date);
    assert.match(ar(blocked[0].message), /«أقدم».*ومهمة أخرى/);
    assert.match(en(blocked[0].message), /and 1 more task\.$/);
  });
});

describe("computeAlerts — high-severity conflicts", () => {
  test("a task due before its prerequisite → high conflict alert", () => {
    const pre = task({ due_date: addDays(TODAY, 9) });
    const t = task({ due_date: addDays(TODAY, 5) });
    const conflict = computeAlerts([pre, t], [dep(t, pre)], TODAY).find((a) => a.type === "conflict");
    assert.ok(conflict);
    assert.equal(conflict.severity, "high");
    assert.ok(conflict.key.startsWith("conflict.dependency_order:"));
    assert.ok(conflict.key.endsWith(`${t.due_date}~${pre.due_date}`));
  });

  test("medium conflicts (high impact without a date) are not alerts", () => {
    assert.deepEqual(types([task({ impact: 5, due_date: null })]), []);
  });

  test("the overdue-blocker conflict is not repeated as a conflict alert", () => {
    const late = task({ due_date: addDays(TODAY, -2), blocks_others: true });
    assert.deepEqual(types([late]), ["overdue"]);
  });
});

describe("keys, order and helpers", () => {
  test("deterministic: same input in any order → same alerts", () => {
    const list = [
      task({ due_date: addDays(TODAY, -1) }),
      task({ due_date: TODAY }),
      task({ due_date: addDays(TODAY, 2) }),
      task({ due_date: addDays(TODAY, -6) }),
    ];
    const a = computeAlerts(list, [], TODAY);
    const b = computeAlerts([...list].reverse(), [], TODAY);
    assert.deepEqual(a, b);
    assert.deepEqual(
      a.map((x) => x.severity),
      ["high", "high", "medium", "low"],
    );
    assert.equal(a[0].date, addDays(TODAY, -6)); // most overdue first
  });

  test("rescheduling a task changes its key, so a dismissed alert comes back", () => {
    const t = task({ due_date: addDays(TODAY, -1) });
    const [before] = computeAlerts([t], [], TODAY);
    assert.deepEqual(visibleAlerts([before], [before.key]), []);
    const [after] = computeAlerts([{ ...t, due_date: addDays(TODAY, -3) }], [], TODAY);
    assert.notEqual(after.key, before.key);
    assert.equal(visibleAlerts([after], [before.key]).length, 1);
  });

  test("attentionCount counts high + medium; groupBySeverity keeps order and drops empty groups", () => {
    const alerts = computeAlerts(
      [task({ due_date: addDays(TODAY, -1) }), task({ due_date: TODAY }), task({ due_date: addDays(TODAY, 1) })],
      [],
      TODAY,
    );
    assert.equal(attentionCount(alerts), 2);
    assert.deepEqual(
      groupBySeverity(alerts).map((g) => [g.severity, g.alerts.length]),
      [
        ["high", 1],
        ["medium", 1],
        ["low", 1],
      ],
    );
    assert.deepEqual(groupBySeverity(alerts.slice(0, 1)).map((g) => g.severity), ["high"]);
  });
});

test("count labels use the right plural form in both languages", () => {
  const count = (t: typeof ar, n: number) => t("alerts.count", { count: n });
  assert.deepEqual([1, 2, 3, 10, 11].map((n) => count(ar, n)), ["تنبيه واحد", "تنبيهان", "3 تنبيهات", "10 تنبيهات", "11 تنبيهًا"]);
  assert.deepEqual([1, 2, 11].map((n) => count(en, n)), ["1 alert", "2 alerts", "11 alerts"]);
});

test("to-do reminders whose time has come are high alerts that open the to-do", async () => {
  const { reminderAlerts } = await import("./alerts");
  const now = new Date("2026-11-26T10:00:00Z");
  const alerts = reminderAlerts(
    [
      { id: "11111111-1111-1111-1111-111111111111", title: "اتصل", done: false, remind_at: "2026-11-26T09:59:00Z" },
      { id: "22222222-2222-2222-2222-222222222222", title: "later", done: false, remind_at: "2026-11-26T10:30:00Z" },
      { id: "33333333-3333-3333-3333-333333333333", title: "done", done: true, remind_at: "2026-11-26T09:00:00Z" },
    ],
    now,
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, "reminder");
  assert.equal(alerts[0].severity, "high");
  assert.equal(alerts[0].href, "/dashboard/todos?list=all&todo=11111111-1111-1111-1111-111111111111");
  // Fits the dismissed_alerts key check: type:uuid:[0-9a-z~#-]
  assert.match(alerts[0].key, /^[a-z_.]{3,40}:[0-9a-f-]{36}:[0-9a-z~#-]{1,40}$/);
});

test("sharing alerts: an invite counts in the bell; new messages link to the chat, newest first", () => {
  const invites = inviteAlerts([
    { id: "11111111-1111-1111-1111-111111111111", project_name: "إطلاق", inviter_name: "محمد", created_at: "2026-11-30T08:00:00Z" },
    { id: "22222222-2222-2222-2222-222222222222", project_name: "Launch", inviter_name: null, created_at: "2026-11-30T09:00:00Z" },
  ]);
  assert.equal(invites[0].severity, "high");
  assert.equal(invites[0].key, "invite:11111111-1111-1111-1111-111111111111:pending");
  assert.equal(invites[0].href, "/dashboard/projects/invite?invite=11111111-1111-1111-1111-111111111111");
  assert.equal(invites[0].message.key, "alerts.messages.invite");
  assert.equal(invites[1].message.key, "alerts.messages.inviteNoName");

  const p1 = "33333333-3333-3333-3333-333333333333";
  const p2 = "44444444-4444-4444-4444-444444444444";
  const messages = messageAlerts([
    { project_id: p1, project_name: "A", unread: 2, last_at: "2026-11-30T08:00:00Z" },
    { project_id: p2, project_name: "B", unread: 1, last_at: "2026-11-30T09:00:00Z" },
    { project_id: p2, project_name: "B", unread: 0, last_at: "2026-11-30T07:00:00Z" },
  ]);
  assert.deepEqual(messages.map((m) => m.task_id), [p2, p1]);
  assert.equal(messages[0].href, `/dashboard/projects/view?project=${p2}&tab=chat`);
  assert.equal(messages[0].key, `message:${p2}:${Date.parse("2026-11-30T09:00:00Z")}`);
  assert.equal(attentionCount([...invites, ...messages]), 4);
  // Keys pass the same check as «تمت المراجعة» (dismissAlerts).
  const ALERT_KEY = /^[a-z_.]{3,40}:[0-9a-f-]{36}:[0-9a-z~#-]{1,40}$/;
  for (const a of [...invites, ...messages]) assert.match(a.key, ALERT_KEY);
});
