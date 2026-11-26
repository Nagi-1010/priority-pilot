import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { AiInsightCard } from "@/components/dashboard/AiInsightCard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { Greeting } from "@/components/dashboard/Greeting";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { PriorityMatrix } from "@/components/dashboard/PriorityMatrix";
import { SeedButton } from "@/components/tasks/SeedButton";
import { ProjectProgress } from "@/components/dashboard/ProjectProgress";
import { TodayTasksPanel } from "@/components/dashboard/TodayTasksPanel";
import { TopTaskHero } from "@/components/dashboard/TopTaskHero";
import { UpcomingTimeline } from "@/components/dashboard/UpcomingTimeline";
import { byDueThenImpact, computeMetrics, focusMessage } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";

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
  const { user, today, tasks, projects, loadError } = await getDashboardData();
  const metrics = computeMetrics(tasks, projects, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  // Placeholder pick until Step 3's priority score: open tasks are already sorted by due date, then impact.
  const topTask = metrics.todayList[0] ?? tasks.filter((t) => t.status !== "done").sort(byDueThenImpact)[0];

  return (
    <div className="animate-fade-in space-y-6">
      <Greeting name={user.name} today={today} message={focusMessage(metrics)} />

      {metrics.totalCount === 0 && projects.length === 0 && !loadError && process.env.NODE_ENV !== "production" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong/80 bg-surface px-4 py-3">
          <p className="text-sm text-ink-muted">بيئة تطوير: جرّب لوحة التحكم ببيانات مشروع تجريبي واقعي.</p>
          <SeedButton />
        </div>
      )}

      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}

      <KpiGrid metrics={metrics} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TopTaskHero
            task={topTask}
            projectName={topTask?.project_id ? projectNames.get(topTask.project_id) : undefined}
            today={today}
          />
        </div>
        <AiInsightCard />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayTasksPanel tasks={metrics.todayList} today={today} projectNames={projectNames} />
        </div>
        <AlertsPanel overdue={metrics.overdue} today={today} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PriorityMatrix matrix={metrics.matrix} />
        </div>
        <UpcomingTimeline days={metrics.upcoming} today={today} />
      </div>

      <ProjectProgress projects={metrics.projects} />
    </div>
  );
}
