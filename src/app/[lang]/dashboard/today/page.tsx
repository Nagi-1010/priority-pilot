import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import { CalendarCheck, CircleCheck, Clock } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { TodayPlanList, WaitingList } from "@/components/today/TodayPlanList";
import { Alert } from "@/components/ui/Alert";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getDashboardData } from "@/lib/dashboard/queries";
import { planToday } from "@/lib/dashboard/today";
import { habitMinutesToday, minutesToHours } from "@/lib/habits/stats";
import { getHabitsData } from "@/lib/habits/queries";
import { hoursLabel } from "@/lib/priority/conflicts";
import { byPriority, withPriority } from "@/lib/priority/score";

export const generateMetadata = pageTitle("nav.today");

export default function TodayPage() {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TodaySkeleton />}>
        <TodayContent />
      </Suspense>
    </div>
  );
}

async function TodayContent() {
  const t = await getT();
  const [{ today, tasks, projects, dependencies, loadError }, habitsData] = await Promise.all([
    getDashboardData(),
    getHabitsData(),
  ]);
  const open = withPriority(tasks, dependencies, today)
    .filter((t) => t.status !== "done")
    .sort(byPriority);
  const plan = planToday(open, tasks, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  // Today's habits with a duration (not done yet) count in the day's load.
  const habitHours = minutesToHours(habitMinutesToday(habitsData.habits, habitsData.logs, today));
  const hours = plan.hours + habitHours;
  const over = hours > plan.capacity;

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.today")}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t.date(today, "long")}</p>
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <KpiCard
          label={t("today.kpi.inPlan")}
          value={plan.items.length}
          icon={CalendarCheck}
          tone="brand"
        />
        <KpiCard
          label={t("today.kpi.effort")}
          value={t(hoursLabel(hours))}
          hint={
            over
              ? t("today.kpi.overCapacity", { capacity: hoursLabel(plan.capacity) })
              : habitHours > 0
                ? t("today.kpi.withHabits", { hours: hoursLabel(habitHours) })
                : undefined
          }
          icon={Clock}
          tone={over ? "danger" : "brand"}
          alert={over}
          footer={
            <ProgressBar
              value={(hours / plan.capacity) * 100}
              tone={over ? "danger" : "brand"}
              label={t("today.kpi.effortOfCapacity")}
            />
          }
        />
        <KpiCard
          label={t("today.kpi.doneToday")}
          value={plan.doneToday}
          icon={CircleCheck}
          tone="success"
        />
      </div>

      <TodayPlanList items={plan.items} today={today} projectNames={projectNames} />
      <WaitingList items={plan.waiting} today={today} />
    </>
  );
}
