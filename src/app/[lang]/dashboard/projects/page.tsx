import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, FileText, FolderKanban, Share2, Sparkles, Target } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { iconButtonClasses } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProjectsGridSkeleton } from "@/components/shell/PageSkeletons";
import { deadlineBadge } from "@/components/dashboard/ProjectProgress";
import { NewProjectButton, ProjectCardButtons } from "@/components/projects/ProjectDialog";
import { SeedButton } from "@/components/tasks/SeedButton";
import { InviteCard } from "@/components/sharing/InviteCard";
import { PeopleStack } from "@/components/sharing/PeopleStack";
import { SharedProjectsGrid } from "@/components/sharing/SharedProjectsGrid";
import { getMyInvites, getSharingOverview } from "@/lib/sharing/queries";
import { projectHref } from "@/lib/sharing/roles";
import { computeMetrics } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { getReportedProjectIds } from "@/lib/reports/queries";

export const generateMetadata = pageTitle("nav.projects");

export default async function ProjectsPage() {
  const t = await getT();
  return (
    <div className="animate-fade-in space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.projects")}</h1>
        <NewProjectButton />
      </header>
      <Suspense fallback={<ProjectsGridSkeleton />}>
        <ProjectsContent />
      </Suspense>
    </div>
  );
}

async function ProjectsContent() {
  const t = await getT();
  const [{ tasks, projects, dependencies, today, loadError }, reported, sharing, invites] = await Promise.all([
    getDashboardData(),
    getReportedProjectIds(),
    getSharingOverview(),
    getMyInvites(),
  ]);
  const progress = computeMetrics(tasks, projects, dependencies, today).projects;
  const openByProject = new Map<string, number>();
  for (const task of tasks) {
    if (task.project_id && task.status !== "done") {
      openByProject.set(task.project_id, (openByProject.get(task.project_id) ?? 0) + 1);
    }
  }

  const invitesSection = invites.length > 0 && (
    <section aria-labelledby="invites-heading" className="space-y-3">
      <h2 id="invites-heading" className="text-sm font-semibold text-ink">
        {t("sharing.invites.title")}
      </h2>
      <ul className="space-y-2">
        {invites.map((invite) => (
          <InviteCard key={invite.id} invite={invite} />
        ))}
      </ul>
    </section>
  );
  const sharedSection = sharing.sharedWithMe.length > 0 && (
    <section aria-labelledby="shared-heading" className="space-y-3">
      <h2 id="shared-heading" className="text-sm font-semibold text-ink">
        {t("sharing.sharedWithMe")}
      </h2>
      <SharedProjectsGrid items={sharing.sharedWithMe} peopleByProject={sharing.peopleByProject} today={today} />
    </section>
  );

  if (progress.length === 0) {
    return (
      <>
        {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
        {invitesSection}
        <EmptyState
          icon={FolderKanban}
          title={t("projects.empty.title")}
          description={t("projects.empty.description")}
          action={
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <NewProjectButton variant="secondary" />
              <SeedButton />
            </div>
          }
        />
        {sharedSection}
      </>
    );
  }

  return (
    <>
      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
      {invitesSection}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {progress.map(({ project, total, done, percent, daysLeft }) => {
          const d = deadlineBadge(daysLeft, total > 0 && percent === 100);
          const open = openByProject.get(project.id) ?? 0;
          const people = sharing.peopleByProject.get(project.id) ?? [];
          return (
            <li
              key={project.id}
              className="flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card group lift"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                    <FolderKanban className="lift-icon size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 dir="auto" className="auto-dir truncate text-sm font-semibold text-ink">
                      <Link href={projectHref(project.id)} className="hover:text-brand-700">
                        {project.name}
                      </Link>
                    </h2>
                    {(d || people.length > 1) && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {d && <Badge tone={d.tone}>{t(d.label)}</Badge>}
                        {people.length > 1 && (
                          <>
                            <Badge tone="brand">
                              <Share2 className="size-3" aria-hidden="true" />
                              {t("sharing.shared")}
                            </Badge>
                            <PeopleStack
                              names={people.map((p) => p.name)}
                              max={3}
                              label={t("sharing.members.count", { count: people.length })}
                            />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  <Link
                    href={`/dashboard/projects/report?project=${project.id}`}
                    className={`${iconButtonClasses} size-8`}
                    aria-label={t("report.open", { name: project.name })}
                    title={t("report.title")}
                  >
                    <FileText className="size-4" aria-hidden="true" />
                  </Link>
                  <ProjectCardButtons project={project} taskCount={total} />
                </div>
              </div>

              {project.goal && (
                <p className="mt-3 flex gap-1.5 text-xs leading-5 text-ink-muted">
                  <Target className="mt-0.5 size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                  <span className="line-clamp-2">{project.goal}</span>
                </p>
              )}

              <div className="mt-auto pt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-muted">
                    {total ? t("projects.doneOf", { done, total }) : t("projects.noTasks")}
                  </span>
                  <span dir="ltr" className="tabular font-semibold text-ink">{percent}%</span>
                </div>
                <ProgressBar
                  value={percent}
                  tone={percent === 100 ? "success" : "brand"}
                  label={t("projects.progressOf", { name: project.name })}
                  className="mt-2"
                />
                {total > 0 && percent === 100 && (
                  <Link
                    href={`/dashboard/projects/report?project=${project.id}`}
                    className={`${buttonClasses("primary", true, "sm")} mt-4`}
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    {reported.has(project.id) ? t("report.ai.view") : t("report.ai.generate")}
                  </Link>
                )}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-ink-subtle">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {project.delivery_date
                      ? t("projects.delivery", { date: { date: project.delivery_date, format: "short" } })
                      : t("projects.noDelivery")}
                  </span>
                  <Link
                    href={projectHref(project.id)}
                    className="inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800"
                  >
                    {open ? t("projects.openTasks", { count: open }) : t("projects.tasks")}
                    <ArrowLeft className="ltr:-scale-x-100 size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {sharedSection}
    </>
  );
}
