import assert from "node:assert/strict";
import { test } from "node:test";
import { claimReminder, dueReminders, reminderKey, upcomingReminders } from "./reminders";
import { duePresets, reminderPresets, riyadhInstant, riyadhParts } from "./when";

const NOW = new Date("2026-11-26T10:00:00Z"); // 13:00 in Riyadh, Thursday

const todo = (id: string, remind_at: string | null, done = false) => ({ id, title: id, done, remind_at });

test("due reminders: time has come, open, not dismissed; a new time is a new key", () => {
  const a = todo("a", "2026-11-26T09:00:00Z");
  const b = todo("b", "2026-11-26T09:30:00+00:00");
  const later = todo("c", "2026-11-26T11:00:00Z");
  const finished = todo("d", "2026-11-26T08:00:00Z", true);
  const dismissed = new Set([reminderKey("a", "2026-11-26T09:00:00.000Z")]);
  assert.deepEqual(dueReminders([a, b, later, finished], NOW, dismissed).map((t) => t.id), ["b"]);
  assert.notEqual(reminderKey("a", "2026-11-26T09:00:00Z"), reminderKey("a", "2026-11-27T09:00:00Z"));
  assert.deepEqual(upcomingReminders([a, b, later], NOW, 3_600_000).map((t) => t.id), ["c"]);
});

test("a reminder notifies in one tab only", () => {
  const shared = new Map<string, string>();
  const store = { getItem: (k: string) => shared.get(k) ?? null, setItem: (k: string, v: string) => void shared.set(k, v) };
  const key = reminderKey("a", "2026-11-26T09:00:00Z");
  assert.equal(claimReminder(store, key), true); // tab 1
  assert.equal(claimReminder(store, key), false); // tab 2
});

test("Riyadh wall clock ↔ instant; quick choices", () => {
  assert.equal(riyadhInstant("2026-11-27", "09:00"), "2026-11-27T06:00:00.000Z");
  assert.deepEqual(riyadhParts("2026-11-26T21:30:00Z"), { date: "2026-11-27", time: "00:30" });
  assert.deepEqual(duePresets("2026-11-26"), { today: "2026-11-26", tomorrow: "2026-11-27", nextWeek: "2026-11-29" });
  const r = reminderPresets(NOW);
  assert.equal(r.laterToday, "2026-11-26T13:00:00.000Z"); // 16:00 Riyadh
  assert.equal(r.tomorrow, "2026-11-27T06:00:00.000Z");
  assert.equal(r.nextWeek, "2026-11-29T06:00:00.000Z");
  // At 20:30 Riyadh, 3 hours on is tomorrow → no «لاحقًا اليوم».
  assert.equal(reminderPresets(new Date("2026-11-26T17:30:00Z")).laterToday, null);
});
