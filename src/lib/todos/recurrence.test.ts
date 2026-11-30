import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addMonths,
  nextAfter,
  nextDueDate,
  nextRepeatDates,
  presetRepeat,
  repeatPreset,
  type RepeatingTodo,
} from "./recurrence";

// 2026-11-26 is a Thursday.
const TODAY = "2026-11-26";

function repeating(over: Partial<RepeatingTodo> = {}): RepeatingTodo {
  return {
    id: "t1",
    done: false,
    due_date: TODAY,
    start_date: null,
    remind_at: null,
    repeat_unit: "day",
    repeat_every: 1,
    repeat_days: null,
    ...over,
  };
}

test("presets round-trip to their label; other rules are «مخصّص»", () => {
  for (const p of ["daily", "weekdays", "weekly", "monthly", "yearly"] as const) {
    assert.equal(repeatPreset(presetRepeat(p, TODAY)), p);
  }
  assert.equal(repeatPreset({ unit: "day", every: 2, days: null }), "custom");
  assert.equal(repeatPreset({ unit: "week", every: 1, days: [1, 3] }), "custom");
});

test("work days (Sunday → Thursday) skip Friday and Saturday", () => {
  const r = presetRepeat("weekdays", TODAY);
  assert.equal(nextAfter(r, TODAY), "2026-11-29"); // Thursday → Sunday
  assert.equal(nextAfter(r, "2026-11-29"), "2026-11-30");
});

test("weekly on chosen days, every 2 weeks", () => {
  const r = { unit: "week" as const, every: 2, days: [1, 3] }; // Monday, Wednesday
  assert.equal(nextAfter(r, "2026-11-23"), "2026-11-25"); // Mon → Wed same week
  assert.equal(nextAfter(r, "2026-11-25"), "2026-12-07"); // Wed → Monday two weeks on
});

test("monthly keeps the day of month (31 Jan → 28 Feb → 31 Mar); yearly 29 Feb → 28 Feb", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  const r = presetRepeat("monthly", "2026-01-31");
  assert.equal(nextDueDate(r, "2026-01-31", "2026-02-01"), "2026-02-28");
  assert.equal(nextDueDate(r, "2026-01-31", "2026-03-01"), "2026-03-31");
  assert.equal(nextDueDate(presetRepeat("yearly", "2028-02-29"), "2028-02-29", "2028-03-01"), "2029-02-28");
});

test("a late daily to-do gives today, not another late one", () => {
  assert.equal(nextDueDate(presetRepeat("daily", TODAY), "2026-11-16", TODAY), TODAY);
  assert.equal(nextDueDate(presetRepeat("daily", TODAY), TODAY, TODAY), "2026-11-27");
});

test("the next to-do moves its start date and reminder by the same number of days", () => {
  const next = nextRepeatDates(
    repeating({
      repeat_unit: "week",
      repeat_days: [4],
      start_date: "2026-11-24",
      remind_at: "2026-11-26T06:00:00Z",
    }),
    TODAY,
    false,
  );
  assert.deepEqual(next, {
    due_date: "2026-12-03",
    start_date: "2026-12-01",
    remind_at: "2026-12-03T06:00:00.000Z",
  });
});

test("no due date: counts from today", () => {
  assert.equal(nextRepeatDates(repeating({ due_date: null }), TODAY, false)?.due_date, "2026-11-27");
});

test("never twice: already done (double click), or the follower exists (done → undo → done)", () => {
  assert.equal(nextRepeatDates(repeating({ repeat_unit: null }), TODAY, false), null);
  // First «إنجاز»: creates the next one.
  assert.ok(nextRepeatDates(repeating(), TODAY, false));
  // Second fast click: the to-do is already done → nothing.
  assert.equal(nextRepeatDates(repeating({ done: true }), TODAY, false), null);
  // Undo, then done again: not done any more, but its follower exists → nothing.
  assert.equal(nextRepeatDates(repeating(), TODAY, true), null);
});
