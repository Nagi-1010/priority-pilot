import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import { getMyInvites, getUnreadChats } from "@/lib/sharing/queries";
import { attentionCount, computeAlerts, inviteAlerts, messageAlerts, reminderAlerts, visibleAlerts } from "./alerts";

/**
 * Rule-based alerts for the signed-in user minus the ones marked «تمت المراجعة».
 * Shares the request-cached dashboard data, so the bell and the page don't query twice.
 * Reads cookies → render inside <Suspense>.
 */
export const getAlerts = cache(async () => {
  const { today, tasks, dependencies, loadError } = await getDashboardData();
  const supabase = await createClient();
  const [{ data, error }, reminders, invites, unread] = await Promise.all([
    supabase.from("dismissed_alerts").select("alert_key"),
    // Open to-dos whose reminder time has come (RLS: own rows only).
    supabase
      .from("todos")
      .select("id, title, done, remind_at")
      .eq("done", false)
      .lte("remind_at", new Date().toISOString()),
    getMyInvites(),
    getUnreadChats(),
  ]);
  if (reminders.error) console.error("[alerts] reminders query failed:", reminders.error.message);
  // A missing table (migration not run yet) just means nothing is dismissed.
  if (error) console.error("[alerts] dismissed_alerts query failed:", error.message);

  const all = [
    ...inviteAlerts(invites),
    ...reminderAlerts(reminders.data ?? [], new Date()),
    ...messageAlerts(unread),
    ...computeAlerts(tasks, dependencies, today),
  ];
  const visible = visibleAlerts(all, (data ?? []).map((r) => r.alert_key as string));
  return {
    today,
    visible,
    reviewedCount: all.length - visible.length,
    attention: attentionCount(visible),
    loadError,
    dismissError: Boolean(error),
  };
});
