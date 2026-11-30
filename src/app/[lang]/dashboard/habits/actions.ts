"use server";

import { refresh } from "next/cache";
import { msg, type Msg } from "@/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { todayISO } from "@/lib/dashboard/dates";
import { readHabitForm, validateHabit, type HabitField } from "@/lib/habits/validation";
import { hasErrors, type FieldErrors } from "@/lib/auth/validation";
import { isUuid } from "@/lib/tasks/validation";

export type HabitFormState = { error?: Msg; fieldErrors?: FieldErrors<HabitField>; savedAt?: number };
type Result = { error?: Msg };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(error: { code?: string; message: string }): Msg {
  console.error("[habits]", error.code, error.message);
  return msg(error.code === "42501" ? "actions.noPermission" : "habits.errors.saveFailed");
}

export async function saveHabit(_prev: HabitFormState, formData: FormData): Promise<HabitFormState> {
  await getCurrentUser();
  const input = readHabitForm(formData);
  const fieldErrors = validateHabit(input);
  if (hasErrors(fieldErrors)) return { fieldErrors };
  if (input.id && !isUuid(input.id)) return { error: msg("habits.errors.notFound") };

  const row = { name: input.name, icon: input.icon, color: input.color, days: input.days, minutes: input.minutes };
  const supabase = await createClient();
  const { data, error } = input.id
    ? await supabase.from("habits").update(row).eq("id", input.id).select("id")
    : await supabase.from("habits").insert(row).select("id");
  if (error) return { error: fail(error) };
  if (!data?.length) return { error: msg("habits.errors.notFound") };
  refresh();
  return { savedAt: Date.now() };
}

export async function deleteHabit(id: string): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(id)) return { error: msg("habits.errors.notFound") };
  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", id);
  if (error) return { error: fail(error) };
  refresh();
  return {};
}

/** Ticks or unticks a day in the grid (never a future day). */
export async function setHabitDay(habitId: string, day: string, isDone: boolean): Promise<Result> {
  await getCurrentUser();
  if (!isUuid(habitId)) return { error: msg("habits.errors.notFound") };
  if (!DATE.test(day) || day > todayISO()) return { error: msg("habits.errors.futureDay") };
  const supabase = await createClient();
  const { error } = isDone
    ? await supabase.from("habit_logs").upsert({ habit_id: habitId, day }, { onConflict: "habit_id,day", ignoreDuplicates: true })
    : await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("day", day);
  if (error) return { error: fail(error) };
  refresh();
  return {};
}
