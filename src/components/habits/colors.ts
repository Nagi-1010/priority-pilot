import type { HabitColor } from "@/lib/habits/stats";

/** Classes per habit color (full strings so Tailwind sees them): `tile` = tinted icon box, `on` = solid fill. */
export const HABIT_SWATCH: Record<HabitColor, { tile: string; on: string }> = {
  brand: { tile: "bg-brand-50 ring-brand-200", on: "bg-brand-600 border-brand-600" },
  violet: { tile: "bg-violet-500/10 ring-violet-500/30", on: "bg-violet-600 border-violet-600" },
  success: { tile: "bg-success-50 ring-success-200", on: "bg-success-600 border-success-600" },
  warning: { tile: "bg-warning-50 ring-warning-200", on: "bg-warning-600 border-warning-600" },
  info: { tile: "bg-info-50 ring-info-200", on: "bg-info-600 border-info-600" },
  danger: { tile: "bg-danger-50 ring-danger-200", on: "bg-danger-600 border-danger-600" },
};

export const swatch = (color: string) => HABIT_SWATCH[(color in HABIT_SWATCH ? color : "brand") as HabitColor];
