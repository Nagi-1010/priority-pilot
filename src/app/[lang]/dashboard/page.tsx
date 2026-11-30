import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { AiInsightCard } from "@/components/dashboard/AiInsightCard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { Greeting } from "@/components/dashboard/Greeting";
import { TaskStatusCard } from "@/components/dashboard/TaskStatusCard";
import { PriorityMatrix } from "@/components/dashboard/PriorityMatrix";
import { SeedButton } from "@/components/tasks/SeedButton";
import { ProjectProgress } from "@/components/dashboard/ProjectProgress";
import { TodayTasksPanel } from "@/components/dashboard/TodayTasksPanel";
import { TopTaskHero } from "@/components/dashboard/TopTaskHero";
import { UpcomingTimeline } from "@/components/dashboard/UpcomingTimeline";
import { computeMetrics } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { taskStatusGroups } from "@/lib/dashboard/status";
import { detectConflicts } from "@/lib/priority/conflicts";
import { getSharingOverview } from "@/lib/sharing/queries";

export const generateMetadata = pageTitle("nav.dashboard");

// Cache Components: the data reads the session, so it streams in behind <Suspense>
// while the shell (sidebar + top bar) renders instantly.
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const t = await getT();
  const [{ user, today, tasks, projects, dependencies, loadError }, sharing] = await Promise.all([
    getDashboardData(),
    getSharingOverview(),
  ]);
  const metrics = computeMetrics(tasks, projects, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const topTask = metrics.topTask;
  const status = taskStatusGroups(tasks, dependencies, today);
  // Rule-based conflicts on every request (no AI): only their count shows here; the list lives on /dashboard/ai.
  const conflicts = detectConflicts(tasks, dependencies, today);
  const highConflicts = conflicts.filter((c) => c.severity === "high").length;

  return (
    <div className="animate-fade-in space-y-8">
      <Greeting name={user.name} today={today} />

      {metrics.totalCount === 0 && projects.length === 0 && !loadError && process.env.NODE_ENV !== "production" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong/80 bg-surface px-4 py-3">
          <p className="text-sm text-ink-muted">{t("dashboard.devSeed")}</p>
          <SeedButton />
        </div>
      )}

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      <TaskStatusCard
        counts={{
          overdue: status.overdue.length,
          today: status.today.length,
          critical: status.critical.length,
          done: status.done.length,
        }}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TopTaskHero
            task={topTask}
            projectName={topTask?.project_id ? projectNames.get(topTask.project_id) : undefined}
            today={today}
          />
        </div>
        <AiInsightCard
          enabled={Boolean(process.env.ANTHROPIC_API_KEY)}
          conflictsCount={conflicts.length}
          highConflicts={highConflicts}
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayTasksPanel tasks={metrics.todayList} today={today} projectNames={projectNames} />
        </div>
        <AlertsPanel overdue={metrics.overdue} today={today} conflictsCount={conflicts.length} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PriorityMatrix matrix={metrics.matrix} />
        </div>
        <UpcomingTimeline days={metrics.upcoming} today={today} />
      </div>

      <ProjectProgress
        projects={metrics.projects}
        peopleByProject={sharing.peopleByProject}
        sharedWithMe={sharing.sharedWithMe}
        today={today}
      />
    </div>
  );
}
