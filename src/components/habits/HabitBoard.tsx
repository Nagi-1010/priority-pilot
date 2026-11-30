"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Flame, Plus, Repeat, Target } from "lucide-react";
import { useT } from "@/i18n/client";
import { setHabitDay } from "@/app/[lang]/dashboard/habits/actions";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { Button } from "@/components/ui/Button";
import { cardClasses } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { toast } from "@/components/ui/Toast";
import {
  isDue,
  logsByHabit,
  overallWeekRate,
  streak,
  todayHabits,
  weekDays,
  weekRate,
  type Habit,
  type HabitLog,
} from "@/lib/habits/stats";
import { HabitDialog } from "./HabitDialog";
import { swatch } from "./colors";

type LogAction = { habit_id: string; day: string; done: boolean };

/** Notion-style weekly habit grid: rows = habits, columns = Sunday → Saturday, with 🔥 streak and weekly rate. */
export function HabitBoard({ habits, logs, today }: { habits: Habit[]; logs: HabitLog[]; today: string }) {
  const t = useT();
  const [offset, setOffset] = useState(0);
  const [, startTransition] = useTransition();
  const [items, apply] = useOptimistic(logs, (state: HabitLog[], a: LogAction) =>
    a.done
      ? [...state, { habit_id: a.habit_id, day: a.day }]
      : state.filter((l) => !(l.habit_id === a.habit_id && l.day === a.day)),
  );

  const days = weekDays(today, offset);
  const byHabit = logsByHabit(items);
  const overall = overallWeekRate(habits, items, days, today);
  const todayCount = todayHabits(habits, items, today);
  const bestStreak = Math.max(0, ...habits.map((h) => streak(h, byHabit.get(h.id) ?? new Set(), today)));

  function toggle(habit: Habit, day: string, done: boolean) {
    startTransition(async () => {
      apply({ habit_id: habit.id, day, done });
      const r = await setHabitDay(habit.id, day, done);
      if (r.error) toast(t(r.error), "error");
    });
  }

  const newButton = (
    <HabitDialog
      trigger={(open) => (
        <Button size="sm" onClick={open}>
          <Plus className="size-4" aria-hidden="true" />
          {t("habits.new")}
        </Button>
      )}
    />
  );

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.habits")}</h1>
        {habits.length > 0 && newButton}
      </header>

      {habits.length === 0 ? (
        <div className={cardClasses()}>
          <EmptyState
            icon={Repeat}
            title={t("habits.empty.title")}
            description={t("habits.empty.description")}
            action={newButton}
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <KpiCard
              label={t("habits.kpi.today")}
              value={t("habits.kpi.ofCount", { done: todayCount.done, total: todayCount.due })}
              icon={CircleCheck}
              tone="success"
            />
            <KpiCard
              label={t(offset === 0 ? "habits.kpi.weekRate" : "habits.kpi.weekRateOf")}
              value={`\u2066${overall.percent}%\u2069`}
              icon={Target}
              tone="brand"
              footer={<ProgressBar value={overall.percent} label={t("habits.kpi.weekRate")} />}
            />
            <KpiCard
              label={t("habits.kpi.bestStreak")}
              value={t("time.days", { count: bestStreak })}
              icon={Flame}
              tone="critical"
            />
          </div>

          <section className={`${cardClasses()} overflow-hidden`}>
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="flex items-center gap-1">
                <IconButton label={t("habits.prevWeek")} onClick={() => setOffset((o) => o - 1)}>
                  <ChevronRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
                </IconButton>
                <p className="tabular px-1 text-sm font-medium text-ink">
                  {t("habits.weekRange", { from: { date: days[0], format: "short" }, to: { date: days[6], format: "short" } })}
                </p>
                <IconButton label={t("habits.nextWeek")} onClick={() => setOffset((o) => o + 1)} disabled={offset >= 0}>
                  <ChevronLeft className="size-4 ltr:-scale-x-100" aria-hidden="true" />
                </IconButton>
              </div>
              {offset !== 0 && (
                <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>
                  {t("habits.thisWeek")}
                </Button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-muted">
                    <th scope="col" className="sticky start-0 z-10 bg-surface px-4 py-2.5 text-start font-medium">
                      {t("habits.columns.habit")}
                    </th>
                    {days.map((d) => (
                      <th
                        key={d}
                        scope="col"
                        className={`px-1 py-2.5 text-center font-medium ${d === today ? "text-brand-700" : ""}`}
                      >
                        <span className="block">{t.date(d, "weekdayShort")}</span>
                        <span
                          className={`tabular mx-auto mt-0.5 grid size-6 place-items-center rounded-full ${
                            d === today ? "bg-brand-600 text-on-brand" : "text-ink-subtle"
                          }`}
                        >
                          {t.date(d, "day")}
                        </span>
                      </th>
                    ))}
                    <th scope="col" className="px-3 py-2.5 text-center font-medium">
                      {t("habits.columns.streak")}
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-end font-medium">
                      {t("habits.columns.rate")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {habits.map((h) => {
                    const done = byHabit.get(h.id) ?? new Set<string>();
                    const s = streak(h, done, today);
                    const r = weekRate(h, done, days, today);
                    const color = swatch(h.color);
                    return (
                      <tr key={h.id} className="border-b border-line last:border-0 hover:bg-surface-muted/60">
                        <th scope="row" className="sticky start-0 z-10 bg-surface px-4 py-2.5 text-start font-normal">
                          <HabitDialog
                            habit={h}
                            trigger={(open) => (
                              <button type="button" onClick={open} className="flex max-w-56 items-center gap-2.5 text-start">
                                <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-base ring-1 ${color.tile}`} aria-hidden="true">
                                  {h.icon}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate font-medium text-ink auto-dir" dir="auto">
                                    {h.name}
                                  </span>
                                  {h.minutes && (
                                    <span className="tabular block text-xs text-ink-subtle">
                                      {t("habits.minutes", { count: h.minutes })}
                                    </span>
                                  )}
                                </span>
                              </button>
                            )}
                          />
                        </th>
                        {days.map((d) => {
                          if (!isDue(h, d)) {
                            return (
                              <td key={d} className="px-1 py-2.5 text-center">
                                <span className="mx-auto block h-0.5 w-2.5 rounded-full bg-line" aria-hidden="true" />
                              </td>
                            );
                          }
                          const checked = done.has(d);
                          const future = d > today;
                          return (
                            <td key={d} className={`px-1 py-2.5 text-center ${d === today ? "bg-brand-50/50" : ""}`}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                aria-label={`${h.name} — ${t.date(d, "long")}`}
                                disabled={future}
                                onClick={() => toggle(h, d, !checked)}
                                className={`mx-auto grid size-7 place-items-center rounded-md border-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                  checked ? `${color.on} text-on-brand` : "border-line-strong bg-surface hover:border-ink-subtle"
                                }`}
                              >
                                {checked && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
                              </button>
                            </td>
                          );
                        })}
                        <td className="tabular px-3 py-2.5 text-center text-sm font-medium whitespace-nowrap text-ink">
                          {s > 0 ? (
                            <span title={t("time.days", { count: s })}>🔥 {s}</span>
                          ) : (
                            <span className="text-ink-subtle">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="ms-auto flex w-24 items-center justify-end gap-2">
                            <ProgressBar value={r.percent} tone={r.percent >= 80 ? "success" : "brand"} className="flex-1" />
                            <span dir="ltr" className="tabular w-9 text-end text-xs font-medium text-ink">{r.percent}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
