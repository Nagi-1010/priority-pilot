/** To-do reminders: which are due, and a stable key per reminder (for the bell and «تمت المراجعة»). Pure. */

export type RemindableTodo = { id: string; title: string; done: boolean; remind_at: string | null };

/**
 * `reminder:<id>:<minute>` (the minute in base 36, so the key also fits `dismissed_alerts`); a new
 * reminder time gives a new key, so it rings again.
 */
export const reminderKey = (id: string, remindAt: string) =>
  `reminder:${id}:${Math.floor(Date.parse(remindAt) / 60_000).toString(36)}`;

/** The instant (ms) a reminder key is for; NaN when it is not a reminder key. */
export const reminderKeyTime = (key: string) => parseInt(key.split(":")[2] ?? "", 36) * 60_000;

/** Open to-dos whose reminder time has come and that were not dismissed, latest first. */
export function dueReminders<T extends RemindableTodo>(todos: T[], now: Date, dismissed: Set<string>): T[] {
  return todos
    .filter((t) => !t.done && t.remind_at && Date.parse(t.remind_at) <= now.getTime())
    .filter((t) => !dismissed.has(reminderKey(t.id, t.remind_at!)))
    .sort((a, b) => Date.parse(b.remind_at!) - Date.parse(a.remind_at!));
}

/** Open to-dos whose reminder rings within the next `windowMs` (the open app sets timers for them). */
export function upcomingReminders<T extends RemindableTodo>(todos: T[], now: Date, windowMs: number): T[] {
  const from = now.getTime();
  return todos
    .filter((t) => !t.done && t.remind_at)
    .filter((t) => {
      const at = Date.parse(t.remind_at!);
      return at > from && at <= from + windowMs;
    })
    .sort((a, b) => Date.parse(a.remind_at!) - Date.parse(b.remind_at!));
}

/** Minimal Storage (localStorage) so the claim is testable. */
export type KeyStore = Pick<Storage, "getItem" | "setItem">;

/**
 * Claims a reminder for this tab: true for the first tab only (shared localStorage), so a to-do
 * open in two tabs notifies once. The caller holds a Web Lock around it to close the tiny race.
 */
export function claimReminder(store: KeyStore, key: string): boolean {
  if (!key.startsWith("reminder:")) return false;
  const slot = `pp-reminded:${key}`;
  if (store.getItem(slot)) return false;
  store.setItem(slot, "1");
  return true;
}
