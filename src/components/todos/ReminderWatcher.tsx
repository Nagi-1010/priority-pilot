"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import { dirOf } from "@/i18n/config";
import { upcomingReminders, type UpcomingReminder } from "@/app/[lang]/dashboard/todos/actions";
import { toast } from "@/components/ui/Toast";
import { todoHref } from "@/lib/alerts/alerts";
import { claimReminder, reminderKey, reminderKeyTime } from "@/lib/todos/reminders";
import { showSystemNotification } from "./notifications";

/** Other code (the to-do list) fires this after a change so the timers are set again at once. */
export const REMINDERS_CHANGED = "pp-reminders-changed";
export const remindersChanged = () => window.dispatchEvent(new Event(REMINDERS_CHANGED));

const POLL_MS = 5 * 60_000;
/** A hidden tab waits a little so a visible one (if any) claims the reminder first. */
const HIDDEN_DELAY_MS = 1_500;
const CLAIM_TTL_MS = 2 * 86_400_000;

/** Claim under a Web Lock (one tab at a time) so two tabs never both notify. */
async function claim(key: string): Promise<boolean> {
  const run = () => claimReminder(window.localStorage, key);
  try {
    if (navigator.locks) return await navigator.locks.request("pp-reminders", run);
  } catch {
    /* fall through */
  }
  return run();
}

/** Forget claims older than two days (localStorage stays small). */
function pruneClaims() {
  const now = Date.now();
  for (let i = window.localStorage.length - 1; i >= 0; i--) {
    const k = window.localStorage.key(i);
    if (!k?.startsWith("pp-reminded:")) continue;
    const at = reminderKeyTime(k.slice("pp-reminded:".length));
    if (!Number.isFinite(at) || now - at > CLAIM_TTL_MS) window.localStorage.removeItem(k);
  }
}

/**
 * Rings to-do reminders while the app is open (a tab or the installed app): an in-app message,
 * a browser notification (when allowed) and the bell (refresh). It loads the next 26 hours of
 * reminders on start, every 5 minutes, when the tab comes back and after a change, and sets a
 * timer for each. Mounted once in the dashboard layout; renders nothing.
 */
export function ReminderWatcher() {
  const t = useT();
  const router = useRouter();
  const timers = useRef(new Map<string, number>());
  // Latest t / router for the timers (they outlive renders).
  const ctx = useRef({ t, router });
  useEffect(() => {
    ctx.current = { t, router };
  });

  useEffect(() => {
    let alive = true;
    const all = timers.current;

    async function ring(r: UpcomingReminder) {
      const key = reminderKey(r.id, r.remind_at);
      if (document.visibilityState !== "visible") await new Promise((res) => setTimeout(res, HIDDEN_DELAY_MS));
      if (!alive) return;
      const { t, router } = ctx.current;
      const href = todoHref(r.id);
      if (await claim(key)) {
        toast(t("todos.reminder.toast", { title: r.title }), "reminder", { label: t("todos.reminder.open"), href });
        showSystemNotification(t("todos.reminder.notificationTitle"), {
          body: r.title,
          tag: key,
          lang: t.locale,
          dir: dirOf(t.locale),
          onClick: () => router.push(href),
        });
      }
      // Every open tab updates its bell.
      router.refresh();
    }

    async function load() {
      const list = await upcomingReminders().catch(() => [] as UpcomingReminder[]);
      if (!alive) return;
      const now = Date.now();
      const keep = new Set<string>();
      for (const r of list) {
        const key = reminderKey(r.id, r.remind_at);
        keep.add(key);
        if (all.has(key)) continue;
        const wait = Math.max(0, Date.parse(r.remind_at) - now);
        all.set(
          key,
          window.setTimeout(() => {
            all.delete(key);
            void ring(r);
          }, wait),
        );
      }
      // A reminder that was moved, removed or done: drop its timer.
      for (const [key, id] of all) {
        if (!keep.has(key)) {
          window.clearTimeout(id);
          all.delete(key);
        }
      }
    }

    pruneClaims();
    void load();
    const poll = window.setInterval(load, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(REMINDERS_CHANGED, load);
    return () => {
      alive = false;
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(REMINDERS_CHANGED, load);
      for (const id of all.values()) window.clearTimeout(id);
      all.clear();
    };
  }, []);

  return null;
}
