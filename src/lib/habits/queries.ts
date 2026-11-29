import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { addDays, todayISO } from "@/lib/dashboard/dates";
import type { Habit, HabitLog } from "./stats";

/** How far back logs are read (enough for any streak worth showing). */
const LOG_DAYS = 400;

/** The signed-in user's habits and recent logs (RLS: own rows only). Reads cookies → inside <Suspense>. */
export const getHabitsData = cache(async () => {
  await getCurrentUser();
  const supabase = await createClient();
  const today = todayISO();
  const [habits, logs] = await Promise.all([
    supabase.from("habits").select("id, name, icon, color, days, minutes, created_at").order("created_at"),
    supabase.from("habit_logs").select("habit_id, day").gte("day", addDays(today, -LOG_DAYS)),
  ]);
  if (habits.error) console.error("[habits] query failed:", habits.error.message);
  if (logs.error) console.error("[habits] logs query failed:", logs.error.message);
  return {
    today,
    habits: (habits.data ?? []).map(
      (h): Habit => ({
        id: h.id,
        name: h.name,
        icon: h.icon,
        color: h.color,
        days: h.days,
        minutes: h.minutes,
        since: todayISO(new Date(h.created_at)),
      }),
    ),
    logs: (logs.data ?? []) as HabitLog[],
    loadError: Boolean(habits.error || logs.error),
  };
});
