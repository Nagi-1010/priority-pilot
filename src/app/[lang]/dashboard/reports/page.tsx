import { Suspense } from "react";
import Link from "next/link";
import { CircleCheck, Clock, Flame, Sparkles, type LucideIcon } from "lucide-react";
import { TaskRow } from "@/components/dashboard/TaskRow";
import { WeeklySummary } from "@/components/reports/WeeklySummary";
import { PrintButton } from "@/components/report/PrintButton";
import { LogoMark } from "@/components/ui/Logo";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT, pageTitle } from "@/i18n/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import type { ScoredTask } from "@/lib/dashboard/types";
import { parseReportWeek, REPORT_LIST_LIMIT, REPORT_WEEKS, weeklyReport } from "@/lib/reports/weekly";

export const generateMetadata = pageTitle("nav.weeklyReport");

type Props = PageProps<"/[lang]/dashboard/reports">;

/**
 * «التقرير الأسبوعي»: the week in numbers (real data only) + an optional Claude summary for management.
 * ?week=last shows the previous Sunday → Saturday (done + completion); overdue and critical stay "now".
 */
export default function WeeklyReportPage({ searchParams }: Props) {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TodaySkeleton />}>
        <ReportContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReportContent({ searchParams }: Pick<Props, "searchParams">) {
  const week = parseReportWeek((await searchParams).week);
  const [t, { today, tasks, projects, dependencies, loadError }] = await Promise.all([getT(), getDashboardData()]);
  const r = weeklyReport(tasks, dependencies, today, week);
  const last = week === "last";
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  type Stat = { key: "done" | "overdue" | "critical"; label: string; empty: string; icon: LucideIcon; tone: string };
  const stats: Stat[] = [
    {
      key: "done",
      label: last ? t("reports.last.done") : t("reports.stats.done"),
      empty: last ? t("reports.last.empty") : t("status.empty.done"),
      icon: CircleCheck,
      tone: "bg-success-50 text-success-700",
    },
    {
      key: "overdue",
      label: t("reports.stats.overdue"),
      empty: t("status.empty.overdue"),
      icon: Clock,
      tone: "bg-danger-50 text-danger-700",
    },
    {
      key: "critical",
      label: t("reports.stats.critical"),
      empty: t("status.empty.critical"),
      icon: Flame,
      tone: "bg-critical-50 text-critical-700",
    },
  ];
  const completion = last ? t("reports.last.completion") : t("reports.completion");

  return (
    <div className="report space-y-8">
      {/* Print header (PDF): same look as «تقرير المشروع». */}
      <div className="hidden items-center justify-between gap-3 border-b border-line pb-4 text-xs text-ink-muted print:flex">
        <span className="inline-flex items-center gap-2 font-semibold text-brand-700">
          <LogoMark className="size-5" />
          {t("app.name")}
        </span>
        <span>{t("report.generatedOn", { date: { date: today, format: "long" } })}</span>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.weeklyReport")}</h1>
          <p className="tabular mt-1 text-sm text-ink-muted">
            {t("reports.range", { start: { date: r.start, format: "short" }, end: { date: r.end, format: "short" } })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
        <nav aria-label={t("reports.week.label")} className="inline-flex rounded-lg bg-surface-muted p-1 ring-1 ring-line">
          {REPORT_WEEKS.map((key) => {
            const active = key === week;
            return (
              <Link
                key={key}
                href={key === "last" ? "/dashboard/reports?week=last" : "/dashboard/reports"}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-muted hover:text-ink"
                }`}
              >
                {t(`reports.week.${key}`)}
              </Link>
            );
          })}
        </nav>
        <PrintButton
          fileName={t("reports.fileName", { start: { date: r.start, format: "short" }, end: { date: r.end, format: "short" } })}
        />
        </div>
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ key, label, icon: Icon, tone }) => (
          <Card key={key} className="flex items-center gap-4 p-5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="tabular text-3xl leading-none font-semibold text-ink">{r[key].length}</p>
              <p className="mt-1.5 text-xs text-ink-muted">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      {r.dueThisWeek.percent !== null && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{completion}</span>
            <span dir="ltr" className="tabular font-semibold text-ink">{r.dueThisWeek.percent}%</span>
          </div>
          <ProgressBar value={r.dueThisWeek.percent} tone="success" label={completion} className="mt-3" />
          <p className="tabular mt-2 text-xs text-ink-subtle">
            {t(last ? "reports.last.dueDone" : "reports.dueDone", {
              done: r.dueThisWeek.done,
              total: r.dueThisWeek.total,
            })}
          </p>
        </Card>
      )}

      <Card aria-labelledby="summary-heading" className="print:not-has-[[data-summary]]:hidden">
        <CardHeader id="summary-heading" icon={Sparkles} title={t("reports.summaryTitle")} />
        <div className="px-5 pb-5">
          <WeeklySummary key={week} week={week} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {stats.map(({ key, label, empty, icon }) => (
          <ReportList
            key={key}
            title={label}
            icon={icon}
            tasks={r[key]}
            empty={empty}
            today={today}
            projectNames={projectNames}
          />
        ))}
      </div>
    </div>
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
