import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, FolderKanban, Target } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { deadlineBadge } from "@/components/dashboard/ProjectProgress";
import { NewProjectButton, ProjectCardButtons } from "@/components/projects/ProjectDialog";
import { SeedButton } from "@/components/tasks/SeedButton";
import { formatShortDate } from "@/lib/dashboard/dates";
import { computeMetrics } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";

export const metadata: Metadata = { title: "المشاريع" };

export default function ProjectsPage() {
  return (
    <div className="animate-fade-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">المشاريع</h1>
          <p className="mt-1 text-sm text-ink-muted">أهداف مشاريعك ومواعيد تسليمها ونسبة إنجاز كل منها.</p>
        </div>
        <NewProjectButton />
      </header>
      <Suspense fallback={<ProjectsSkeleton />}>
        <ProjectsContent />
      </Suspense>
    </div>
  );
}

async function ProjectsContent() {
  const { tasks, projects, dependencies, today, loadError } = await getDashboardData();
  const progress = computeMetrics(tasks, projects, dependencies, today).projects;
  const openByProject = new Map<string, number>();
  for (const t of tasks) {
    if (t.project_id && t.status !== "done") openByProject.set(t.project_id, (openByProject.get(t.project_id) ?? 0) + 1);
  }

  if (progress.length === 0) {
    return (
      <>
        {loadError && <Alert tone="error">تعذّر تحميل المشاريع. حدّث الصفحة أو حاول لاحقًا.</Alert>}
        <EmptyState
          icon={FolderKanban}
          title="لا مشاريع بعد"
          description="أنشئ مشروعك الأول بهدفه وموعد تسليمه، ثم أضف مهامه."
          action={
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <NewProjectButton variant="secondary" />
              <SeedButton />
            </div>
          }
        />
      </>
    );
  }

  return (
    <>
      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {progress.map(({ project, total, done, percent, daysLeft }) => {
          const d = deadlineBadge(daysLeft);
          const open = openByProject.get(project.id) ?? 0;
          return (
            <li
              key={project.id}
              className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <FolderKanban className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-ink">{project.name}</h2>
                    {d && (
                      <Badge tone={d.tone} className="mt-1">
                        {d.label}
                      </Badge>
                    )}
                  </div>
                </div>
                <ProjectCardButtons project={project} taskCount={total} />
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
                    {total ? `${done} من ${total} مهام منجزة` : "لا مهام بعد"}
                  </span>
                  <span className="tabular font-semibold text-ink">{percent}%</span>
                </div>
                <ProgressBar
                  value={percent}
                  tone={percent === 100 ? "success" : "brand"}
                  label={`تقدّم ${project.name}`}
                  className="mt-2"
                />
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-ink-subtle">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {project.delivery_date ? `التسليم: ${formatShortDate(project.delivery_date)}` : "بلا موعد تسليم"}
                  </span>
                  <Link
                    href={`/dashboard/tasks?project=${project.id}`}
                    className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700"
                  >
                    المهام{open ? ` المفتوحة (${open})` : ""}
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ProjectsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="جارٍ تحميل المشاريع">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-52 rounded-2xl" />
      ))}
    </div>
  );
}
