/**
 * Keyboard shortcuts of the to-do list. Pure. Keys are matched on `event.code` (the physical key),
 * so they work the same with an Arabic or English keyboard layout. Nothing fires while typing in
 * a field, or with Ctrl / ⌘ / Alt (browser and system shortcuts stay theirs).
 */

export const SHORTCUT_ACTIONS = ["new", "next", "prev", "open", "done", "star", "myday", "delete", "close", "help"] as const;
export type ShortcutAction = (typeof SHORTCUT_ACTIONS)[number];

export type KeyInput = {
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  /** The key went to an input, textarea, select or contenteditable element. */
  editable: boolean;
};

const PLAIN: Record<string, ShortcutAction> = {
  KeyN: "new",
  ArrowDown: "next",
  KeyJ: "next",
  ArrowUp: "prev",
  KeyK: "prev",
  Enter: "open",
  NumpadEnter: "open",
  KeyX: "done",
  KeyS: "star",
  KeyM: "myday",
  Delete: "delete",
  // A Mac keyboard's "delete" key is Backspace.
  Backspace: "delete",
  Escape: "close",
};

export function shortcutFor(e: KeyInput): ShortcutAction | null {
  if (e.editable || e.ctrlKey || e.metaKey || e.altKey) return null;
  // «?» is Shift + the slash key (also «؟» on an Arabic layout).
  if (e.shiftKey) return e.code === "Slash" ? "help" : null;
  return PLAIN[e.code] ?? null;
}

/** The id after / before `current` in `ids` (first / last when there is none yet). */
export function moveCursor(ids: string[], current: string | null, dir: 1 | -1): string | null {
  if (!ids.length) return null;
  const i = current ? ids.indexOf(current) : -1;
  if (i === -1) return dir === 1 ? ids[0] : ids[ids.length - 1];
  return ids[Math.min(ids.length - 1, Math.max(0, i + dir))];
}
