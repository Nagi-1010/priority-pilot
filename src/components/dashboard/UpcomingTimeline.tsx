import { CalendarClock } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { getT } from "@/i18n/server";
import type { DashboardMetrics } from "@/lib/dashboard/metrics";
import { PRIORITY_TONE } from "@/components/ui/PriorityBadge";

const DOT: Record<string, string> = {
  critical: "bg-critical-500",
  high: "bg-high-500",
  medium: "bg-medium-500",
  low: "bg-low-500",
};

const SHOW = 2;

/** Next 7 days, one row per day, with the open tasks due that day. */
export async function UpcomingTimeline({ days, today }: { days: DashboardMetrics["upcoming"]; today: string }) {
  const t = await getT();
  const total = days.reduce((n, d) => n + d.tasks.length, 0);

  return (
    <Card aria-labelledby="upcoming-heading">
      <CardHeader
        id="upcoming-heading"
        icon={CalendarClock}
        title={t("dashboard.upcoming")}
        action={total > 0 && <span className="tabular text-sm font-semibold text-ink-muted">{total}</span>}
      />
      <ol className="px-5 pb-4">
        {days.map((day, i) => {
          const isToday = day.date === today;
          const last = i === days.length - 1;
          return (
            <li key={day.date} className="relative flex gap-3 pb-3">
              {!last && <span aria-hidden="true" className="absolute top-5 bottom-0 start-[5px] w-px bg-line" />}
              <span
                aria-hidden="true"
                className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-surface ${
                  isToday ? "bg-brand-600" : day.tasks.length ? "bg-ink-subtle" : "border border-line-strong bg-surface"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`text-sm ${isToday ? "font-semibold text-brand-700" : "font-medium text-ink"}`}>
                    {isToday ? t.cap("time.today") : t.date(day.date, "weekday")}
                    <span className="tabular ms-1.5 text-xs font-normal text-ink-subtle">{t.date(day.date)}</span>
                  </p>
                  {day.tasks.length > 0 && (
                    <span className="tabular shrink-0 text-xs font-medium text-ink-muted">{day.tasks.length}</span>
                  )}
                </div>
                {day.tasks.length > 0 && (
                  <ul className="mt-1 space-y-1">
                    {day.tasks.slice(0, SHOW).map((task) => (
                      <li key={task.id} className="flex items-center gap-1.5 text-xs text-ink-muted">
                        <span
                          className={`size-1.5 shrink-0 rounded-full ${DOT[PRIORITY_TONE[task.priority.level]]}`}
                          aria-hidden="true"
                        />
                        <span dir="auto" className="auto-dir truncate">{task.title}</span>
                      </li>
                    ))}
                    {day.tasks.length > SHOW && (
                      <li className="text-[11px] text-ink-subtle">{t("common.more", { count: day.tasks.length - SHOW })}</li>
                    )}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
