import assert from "node:assert/strict";
import { test } from "node:test";
import { moveCursor, shortcutFor, type KeyInput } from "./shortcuts";

const key = (code: string, over: Partial<KeyInput> = {}): KeyInput => ({
  code,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  editable: false,
  ...over,
});

test("matched on the physical key: an Arabic layout gives the same actions", () => {
  // On an Arabic keyboard KeyN types «ى» and KeyX «ء», but event.code stays the same.
  assert.equal(shortcutFor(key("KeyN")), "new");
  assert.equal(shortcutFor(key("KeyX")), "done");
  assert.equal(shortcutFor(key("KeyS")), "star");
  assert.equal(shortcutFor(key("KeyM")), "myday");
  assert.equal(shortcutFor(key("Slash", { shiftKey: true })), "help");
});

test("Backspace deletes like Delete (Mac)", () => {
  assert.equal(shortcutFor(key("Delete")), "delete");
  assert.equal(shortcutFor(key("Backspace")), "delete");
});

test("nothing while typing in a field, or with Ctrl / ⌘ / Alt", () => {
  for (const code of ["KeyN", "KeyX", "Backspace", "Delete", "Enter", "Escape"]) {
    assert.equal(shortcutFor(key(code, { editable: true })), null);
  }
  assert.equal(shortcutFor(key("KeyN", { ctrlKey: true })), null);
  assert.equal(shortcutFor(key("KeyS", { metaKey: true })), null);
  assert.equal(shortcutFor(key("KeyX", { altKey: true })), null);
  assert.equal(shortcutFor(key("KeyN", { shiftKey: true })), null);
  assert.equal(shortcutFor(key("KeyQ")), null);
});

test("cursor moves through the list and stops at its ends", () => {
  const ids = ["a", "b", "c"];
  assert.equal(moveCursor(ids, null, 1), "a");
  assert.equal(moveCursor(ids, null, -1), "c");
  assert.equal(moveCursor(ids, "b", 1), "c");
  assert.equal(moveCursor(ids, "c", 1), "c");
  assert.equal(moveCursor(ids, "a", -1), "a");
  assert.equal(moveCursor(ids, "gone", 1), "a");
  assert.equal(moveCursor([], "a", 1), null);
});
