import { Suspense } from "react";
import { CircleCheck, Clock, Flame, Sparkles, type LucideIcon } from "lucide-react";
import { TaskRow } from "@/components/dashboard/TaskRow";
import { WeeklySummary } from "@/components/reports/WeeklySummary";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT, pageTitle } from "@/i18n/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import type { ScoredTask } from "@/lib/dashboard/types";
import { REPORT_LIST_LIMIT, weeklyReport } from "@/lib/reports/weekly";

export const generateMetadata = pageTitle("nav.weeklyReport");

/** «التقرير الأسبوعي»: the week in numbers (real data only) + an optional Claude summary for management. */
export default function WeeklyReportPage() {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TodaySkeleton />}>
        <ReportContent />
      </Suspense>
    </div>
  );
}

async function ReportContent() {
  const [t, { today, tasks, projects, dependencies, loadError }] = await Promise.all([getT(), getDashboardData()]);
  const r = weeklyReport(tasks, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  const stats: { key: "done" | "overdue" | "critical"; icon: LucideIcon; tone: string; value: number }[] = [
    { key: "done", icon: CircleCheck, tone: "bg-success-50 text-success-700", value: r.done.length },
    { key: "overdue", icon: Clock, tone: "bg-danger-50 text-danger-700", value: r.overdue.length },
    { key: "critical", icon: Flame, tone: "bg-critical-50 text-critical-700", value: r.critical.length },
  ];

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.weeklyReport")}</h1>
        <p className="tabular mt-1 text-sm text-ink-muted">
          {t("reports.range", { start: { date: r.start, format: "short" }, end: { date: r.end, format: "short" } })}
        </p>
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ key, icon: Icon, tone, value }) => (
          <Card key={key} className="flex items-center gap-4 p-5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="tabular text-3xl leading-none font-semibold text-ink">{value}</p>
              <p className="mt-1.5 text-xs text-ink-muted">{t(`reports.stats.${key}`)}</p>
            </div>
          </Card>
        ))}
      </div>

      {r.dueThisWeek.percent !== null && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{t("reports.completion")}</span>
            <span className="tabular font-semibold text-ink">{r.dueThisWeek.percent}%</span>
          </div>
          <ProgressBar value={r.dueThisWeek.percent} tone="success" label={t("reports.completion")} className="mt-3" />
          <p className="tabular mt-2 text-xs text-ink-subtle">
            {t("reports.dueDone", { done: r.dueThisWeek.done, total: r.dueThisWeek.total })}
          </p>
        </Card>
      )}

      <Card aria-labelledby="summary-heading">
        <CardHeader id="summary-heading" icon={Sparkles} title={t("reports.summaryTitle")} />
        <div className="px-5 pb-5">
          <WeeklySummary />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {stats.map(({ key, icon }) => (
          <ReportList
            key={key}
            title={t(`reports.stats.${key}`)}
            icon={icon}
            tasks={r[key]}
            empty={t(`status.empty.${key}`)}
            today={today}
            projectNames={projectNames}
          />
        ))}
      </div>
    </>
  );

}

type ReportListProps = {
  title: string;
  icon: LucideIcon;
  tasks: ScoredTask[];
  empty: string;
  today: string;
  projectNames: Map<string, string>;
};

/** Up to five tasks of one list (the full lists are on «حالة المهام»). */
function ReportList({ title, icon, tasks, empty, today, projectNames }: ReportListProps) {
  return (
    <Card>
      <CardHeader
        icon={icon}
        title={title}
        action={<span className="tabular text-sm font-semibold text-ink-muted">{tasks.length}</span>}
      />
      {tasks.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-ink-subtle">{empty}</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {tasks.slice(0, REPORT_LIST_LIMIT).map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              projectName={task.project_id ? projectNames.get(task.project_id) : undefined}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
