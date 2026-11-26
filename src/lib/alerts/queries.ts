import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import { attentionCount, computeAlerts, visibleAlerts } from "./alerts";

/**
 * Rule-based alerts for the signed-in user minus the ones marked «تمت المراجعة».
 * Shares the request-cached dashboard data, so the bell and the page don't query twice.
 * Reads cookies → render inside <Suspense>.
 */
export const getAlerts = cache(async () => {
  const { today, tasks, dependencies, loadError } = await getDashboardData();
  const supabase = await createClient();
  const { data, error } = await supabase.from("dismissed_alerts").select("alert_key");
  // A missing table (migration not run yet) just means nothing is dismissed.
  if (error) console.error("[alerts] dismissed_alerts query failed:", error.message);

  const all = computeAlerts(tasks, dependencies, today);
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
