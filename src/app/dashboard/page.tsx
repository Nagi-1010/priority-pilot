import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { AiInsightCard } from "@/components/dashboard/AiInsightCard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { ConflictsPanel } from "@/components/dashboard/ConflictsPanel";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { Greeting } from "@/components/dashboard/Greeting";
import { OverdueBanner } from "@/components/dashboard/OverdueBanner";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { PriorityMatrix } from "@/components/dashboard/PriorityMatrix";
import { SeedButton } from "@/components/tasks/SeedButton";
import { ProjectProgress } from "@/components/dashboard/ProjectProgress";
import { TodayTasksPanel } from "@/components/dashboard/TodayTasksPanel";
import { TopTaskHero } from "@/components/dashboard/TopTaskHero";
import { UpcomingTimeline } from "@/components/dashboard/UpcomingTimeline";
import { computeMetrics, focusMessage } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { detectConflicts, taskTitles, toPanelConflict } from "@/lib/priority/conflicts";

export const metadata: Metadata = { title: "لوحة التحكم" };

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
  const { user, today, tasks, projects, dependencies, loadError } = await getDashboardData();
  const metrics = computeMetrics(tasks, projects, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const topTask = metrics.topTask;
  // Rule-based conflicts on every request (no AI); Claude only runs from the panel button.
  const conflicts = detectConflicts(tasks, dependencies, today).map(toPanelConflict);
  const conflictTitles = taskTitles(tasks, conflicts);
  const highConflicts = conflicts.filter((c) => c.severity === "high").length;

  return (
    <div className="animate-fade-in space-y-6">
      <Greeting name={user.name} today={today} message={focusMessage(metrics)} />

      <OverdueBanner count={metrics.overdue.length} />

      {metrics.totalCount === 0 && projects.length === 0 && !loadError && process.env.NODE_ENV !== "production" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong/80 bg-surface px-4 py-3">
          <p className="text-sm text-ink-muted">بيئة تطوير: جرّب لوحة التحكم ببيانات مشروع تجريبي واقعي.</p>
          <SeedButton />
        </div>
      )}

      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}

      <KpiGrid metrics={metrics} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayTasksPanel tasks={metrics.todayList} today={today} projectNames={projectNames} />
        </div>
        <AlertsPanel overdue={metrics.overdue} today={today} conflictsCount={conflicts.length} />
      </div>

      <ConflictsPanel conflicts={conflicts} titles={conflictTitles} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PriorityMatrix matrix={metrics.matrix} />
        </div>
        <UpcomingTimeline days={metrics.upcoming} today={today} />
      </div>

      <ProjectProgress projects={metrics.projects} />
    </div>
  );
}
