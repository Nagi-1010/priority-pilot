import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { testTranslator } from "./testing";
import { msg } from "./translate";

const ar = testTranslator("ar");
const en = testTranslator("en");

/** Leaf keys of a message file (plural objects count as one leaf). */
function keys(node: unknown, prefix = ""): string[] {
  if (typeof node === "string" || (node && typeof node === "object" && "other" in node)) return [prefix];
  return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}
const load = (locale: string) =>
  JSON.parse(readFileSync(path.resolve(import.meta.dirname, `../messages/${locale}.json`), "utf8"));

test("ar.json and en.json have exactly the same keys", () => {
  assert.deepEqual(keys(load("en")).sort(), keys(load("ar")).sort());
});

test("placeholders, nested messages and dates are filled in the reader's language", () => {
  const m = msg("time.overdueBy", { days: msg("time.days", { count: 3 }) });
  assert.equal(ar(m), "متأخرة 3 أيام");
  assert.equal(en(m), "overdue by 3 days");
  assert.equal(en.cap(m), "Overdue by 3 days");
  assert.equal(ar.date("2026-11-25"), "25 نوفمبر");
  assert.equal(en.date("2026-11-25"), "November 25");
});

test("Arabic plural forms follow Intl.PluralRules (one, two, few, many)", () => {
  assert.deepEqual(
    [1, 2, 3, 11].map((count) => ar("time.days", { count })),
    ["يوم واحد", "يومين", "3 أيام", "11 يومًا"],
  );
});
