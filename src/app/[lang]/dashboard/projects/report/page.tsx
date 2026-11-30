import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { deadlineBadge } from "@/components/dashboard/ProjectProgress";
import { PrintButton } from "@/components/report/PrintButton";
import { ProjectAiReport } from "@/components/report/ProjectAiReport";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { Badge } from "@/components/ui/Badge";
import { LogoMark } from "@/components/ui/Logo";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getT, pageTitle } from "@/i18n/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import { conflictsForProject } from "@/lib/priority/conflicts";
import { isComplete, projectReport } from "@/lib/reports/project";
import { getSavedProjectReport } from "@/lib/reports/queries";
import { isUuid, STATUS_LABELS } from "@/lib/tasks/validation";

export const generateMetadata = pageTitle("report.title");

/** «تقرير المشروع» (?project=<id>): one A4 page per project, saved as PDF from the browser (Arabic RTL or English). */
export default function ProjectReportPage({ searchParams }: PageProps<"/[lang]/dashboard/projects/report">) {
  return (
    <div className="animate-fade-in space-y-6">
      <Suspense fallback={<TodaySkeleton />}>
        <ReportContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const DONE_LIMIT = 10;

async function ReportContent({ searchParams }: Pick<PageProps<"/[lang]/dashboard/projects/report">, "searchParams">) {
  const sp = await searchParams;
  const id = (Array.isArray(sp.project) ? sp.project[0] : sp.project) ?? "";
  if (!isUuid(id)) notFound();
  const [t, { today, tasks, projects, dependencies }, saved] = await Promise.all([
    getT(),
    getDashboardData(),
    getSavedProjectReport(id),
  ]);
  const project = projects.find((p) => p.id === id);
  if (!project) notFound();

  const r = projectReport(project.id, project.delivery_date, tasks, dependencies, today);
  const conflicts = conflictsForProject(tasks, dependencies, today, project.id);
  const deadline = deadlineBadge(r.daysLeft, isComplete(r));
  const fileName = t("report.fileName", { name: project.name, date: today });

  const stats = [
    { label: t("report.kpi.completion"), value: `\u2066${r.percent}%\u2069` },
    { label: t("report.kpi.done"), value: t("report.kpi.ofTotal", { done: r.done.length, total: r.total }) },
    { label: t("report.kpi.overdue"), value: r.overdue, alert: r.overdue > 0 },
    { label: t("report.kpi.critical"), value: r.critical, alert: r.critical > 0 },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
          {t("nav.projects")}
        </Link>
        <PrintButton fileName={fileName} />
      </div>

      <article className="report mx-auto max-w-[210mm] space-y-7 rounded-xl border border-line bg-surface p-6 text-ink shadow-card sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="space-y-4 border-b border-line pb-6">
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2 font-semibold text-brand-700">
              <LogoMark className="size-5" />
              {t("app.name")}
            </span>
            <span>{t("report.generatedOn", { date: { date: today, format: "long" } })}</span>
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">{t("report.title")}</p>
            <h1 dir="auto" className="mt-1 text-2xl font-semibold tracking-tight auto-dir">
              {project.name}
            </h1>
            {project.goal && <p className="mt-2 text-sm leading-6 text-ink-muted">{project.goal}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <span>
              {project.delivery_date
                ? t("projects.delivery", { date: { date: project.delivery_date, format: "long" } })
                : t("projects.noDelivery")}
            </span>
            {deadline && <Badge tone={deadline.tone}>{t(deadline.label)}</Badge>}
          </div>
        </header>

        <ProjectAiReport projectId={project.id} saved={saved} complete={isComplete(r)} />

        <section className="avoid-break space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-lg border border-line bg-surface-muted px-4 py-3">
                <p className="text-xs text-ink-muted">{s.label}</p>
                <p className={`tabular mt-1 text-xl font-semibold ${s.alert ? "text-danger-700" : "text-ink"}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
          <ProgressBar
            value={r.percent}
            tone={r.percent === 100 ? "success" : "brand"}
            label={t("projects.progressOf", { name: project.name })}
          />
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            {t("report.openTasks")} <span className="tabular text-ink-muted">({r.open.length})</span>
          </h2>
          {r.open.length === 0 ? (
            <p className="text-sm text-ink-muted">{t("report.noOpen")}</p>
          ) : (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[34rem] border-collapse text-sm print:min-w-0">
                <thead>
                  <tr className="border-b border-line-strong text-xs text-ink-muted">
                    <th scope="col" className="w-8 py-2 text-start font-medium">#</th>
                    <th scope="col" className="py-2 text-start font-medium">{t("report.columns.task")}</th>
                    <th scope="col" className="py-2 text-start font-medium">{t("report.columns.assignee")}</th>
                    <th scope="col" className="py-2 text-start font-medium">{t("report.columns.due")}</th>
                    <th scope="col" className="py-2 text-start font-medium">{t("report.columns.status")}</th>
                    <th scope="col" className="py-2 text-end font-medium">{t("report.columns.priority")}</th>
                  </tr>
                </thead>
                <tbody>
                  {r.open.map((task, i) => {
                    const late = task.due_date !== null && task.due_date < today;
                    return (
                      <tr key={task.id} className="border-b border-line align-top last:border-0">
                        <td className="tabular py-2.5 text-ink-subtle">{i + 1}</td>
                        <td className="py-2.5 pe-3">
                          <span dir="auto" className="block font-medium auto-dir">
                            {task.title}
                          </span>
                          {task.blocked && <span className="text-xs text-ink-subtle">{t("report.blocked")}</span>}
                        </td>
                        <td className="py-2.5 pe-3 text-ink-muted">{task.assignee_name ?? "—"}</td>
                        <td className={`tabular py-2.5 pe-3 whitespace-nowrap ${late ? "font-medium text-danger-700" : "text-ink-muted"}`}>
                          {task.due_date ? t.date(task.due_date, "short") : "—"}
                        </td>
                        <td className="py-2.5 pe-3 whitespace-nowrap text-ink-muted">{t(STATUS_LABELS[task.status])}</td>
                        <td className="py-2.5 text-end whitespace-nowrap">
                          <PriorityBadge level={task.priority.level} score={task.priority.score} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {conflicts.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-semibold">
              {t("report.conflicts")} <span className="tabular text-ink-muted">({conflicts.length})</span>
            </h2>
            <ul className="space-y-2">
              {conflicts.map((c, i) => (
                <li key={i} className="rounded-lg border border-line px-4 py-3 text-sm">
                  <p className="leading-6">{t(c.message)}</p>
                  <p className="mt-1 text-xs leading-5 text-ink-muted">{t(c.suggestion)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {r.done.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-semibold">
              {t("report.doneTasks")} <span className="tabular text-ink-muted">({r.done.length})</span>
            </h2>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm text-ink-muted sm:grid-cols-2 print:grid-cols-2">
              {r.done.slice(0, DONE_LIMIT).map((task) => (
                <li key={task.id} className="flex gap-2">
                  <span className="text-success-700" aria-hidden="true">✓</span>
                  <span dir="auto" className="min-w-0 auto-dir">
                    {task.title}
                  </span>
                </li>
              ))}
            </ul>
            {r.done.length > DONE_LIMIT && (
              <p className="text-xs text-ink-subtle">{t("common.more", { count: r.done.length - DONE_LIMIT })}</p>
            )}
          </section>
        )}

        <footer className="border-t border-line pt-4 text-xs text-ink-subtle">{t("report.footer")}</footer>
      </article>
    </>
  );
}
