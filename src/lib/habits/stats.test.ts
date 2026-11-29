import assert from "node:assert/strict";
import { test } from "node:test";
import {
  habitMinutesToday,
  isDue,
  minutesToHours,
  overallWeekRate,
  streak,
  todayHabits,
  weekDays,
  weekRate,
  type Habit,
} from "./stats";

const TODAY = "2026-11-26"; // Thursday; week = Sun 22 → Sat 28
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4]; // Sunday → Thursday

function habit(over: Partial<Habit> = {}): Habit {
  return { id: "h1", name: "قراءة", icon: "📖", color: "brand", days: EVERY_DAY, minutes: null, since: "2026-10-01", ...over };
}

test("the week runs Sunday → Saturday", () => {
  assert.deepEqual(weekDays(TODAY), ["2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"]);
  assert.equal(weekDays(TODAY, -1)[0], "2026-11-15");
});

test("a habit is due only on its days and from the day it was created", () => {
  const h = habit({ days: WEEKDAYS, since: "2026-11-24" });
  assert.equal(isDue(h, "2026-11-23"), false); // before it existed
  assert.equal(isDue(h, "2026-11-26"), true); // Thursday
  assert.equal(isDue(h, "2026-11-27"), false); // Friday
});

test("streak counts consecutive done days; today still open doesn't break it", () => {
  const done = new Set(["2026-11-23", "2026-11-24", "2026-11-25"]);
  assert.equal(streak(habit(), done, TODAY), 3);
  done.add(TODAY);
  assert.equal(streak(habit(), done, TODAY), 4);
});

test("streak breaks on a missed due day", () => {
  const done = new Set(["2026-11-21", "2026-11-23", "2026-11-25"]); // 22 and 24 missed
  assert.equal(streak(habit(), done, TODAY), 1);
});

test("streak skips days the habit isn't due", () => {
  // Sunday → Thursday habit: Fri 20 and Sat 21 aren't due, so Thu 19 → Wed 25 is unbroken.
  const done = new Set(["2026-11-19", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25"]);
  assert.equal(streak(habit({ days: WEEKDAYS }), done, TODAY), 5);
});

test("weekly rate = done due days / due days so far", () => {
  const h = habit({ days: WEEKDAYS });
  const r = weekRate(h, new Set(["2026-11-22", "2026-11-23", "2026-11-27"]), weekDays(TODAY), TODAY); // Friday isn't due
  assert.deepEqual(r, { done: 2, due: 5, percent: 40 });
  // Monday: only Sunday and Monday count so far.
  assert.deepEqual(weekRate(h, new Set(["2026-11-22"]), weekDays(TODAY), "2026-11-23"), { done: 1, due: 2, percent: 50 });
  // A past week counts whole.
  assert.equal(weekRate(h, new Set(), weekDays(TODAY, -1), TODAY).due, 5);
});

test("overall rate adds all habits; today's habits are counted", () => {
  const habits = [habit({ id: "a" }), habit({ id: "b", days: [4] })]; // b: Thursdays only
  const logs = [
    { habit_id: "a", day: "2026-11-22" },
    { habit_id: "b", day: TODAY },
  ];
  assert.deepEqual(overallWeekRate(habits, logs, weekDays(TODAY), TODAY), { done: 2, due: 6, percent: 33 });
  assert.deepEqual(todayHabits(habits, logs, TODAY), { due: 2, done: 1 });
});

test("only today's open habits with a duration add to the day's load", () => {
  const habits = [
    habit({ id: "a", minutes: 30 }),
    habit({ id: "b", minutes: 45 }), // done today
    habit({ id: "c", minutes: 20, days: [5] }), // not due on Thursday
    habit({ id: "d" }), // no duration
  ];
  const logs = [{ habit_id: "b", day: TODAY }];
  assert.equal(habitMinutesToday(habits, logs, TODAY), 30);
  assert.equal(minutesToHours(30), 0.5);
  assert.equal(minutesToHours(100), 1.5);
});
