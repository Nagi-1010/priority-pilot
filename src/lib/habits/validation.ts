import { msg } from "@/i18n/translate";
import type { FieldErrors } from "@/lib/auth/validation";
import { HABIT_ICONS, isHabitColor, type HabitColor } from "./stats";

export type HabitField = "name" | "days" | "minutes";

export type HabitInput = {
  id: string;
  name: string;
  icon: string;
  color: HabitColor;
  days: number[];
  minutes: number | null;
  /** Raw minutes text, so "abc" is an error rather than silently empty. */
  minutesRaw: string;
};

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();

export function readHabitForm(formData: FormData): HabitInput {
  const icon = clean(formData.get("icon"));
  const color = clean(formData.get("color"));
  const minutesRaw = clean(formData.get("minutes"));
  const days = [...new Set(formData.getAll("days").map((d) => Number(d)))]
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    .sort();
  return {
    id: clean(formData.get("id")),
    name: clean(formData.get("name")).replace(/\s+/g, " "),
    icon: (HABIT_ICONS as readonly string[]).includes(icon) ? icon : HABIT_ICONS[0],
    color: isHabitColor(color) ? color : "brand",
    days,
    minutes: minutesRaw === "" ? null : Number(minutesRaw),
    minutesRaw,
  };
}

export function validateHabit(v: HabitInput) {
  const errors: FieldErrors<HabitField> = {};
  if (!v.name) errors.name = msg("habits.errors.nameRequired");
  else if (v.name.length > 60) errors.name = msg("habits.errors.nameLong");
  if (v.days.length === 0) errors.days = msg("habits.errors.daysRequired");
  if (v.minutes !== null && !(Number.isInteger(v.minutes) && v.minutes >= 1 && v.minutes <= 600)) {
    errors.minutes = msg("habits.errors.minutesInvalid");
  }
  return errors;
}
