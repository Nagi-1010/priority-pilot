import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { PrioritiesSkeleton } from "@/components/shell/PageSkeletons";
import { ConflictsPanel } from "@/components/dashboard/ConflictsPanel";
import { PriorityMatrix } from "@/components/dashboard/PriorityMatrix";
import { PriorityTaskList } from "@/components/priorities/PriorityTaskList";
import { urgencyMatrix } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { conflictsForProject, taskTitles, toPanelConflict } from "@/lib/priority/conflicts";
import { byPriority, withPriority } from "@/lib/priority/score";
import { isUuid } from "@/lib/tasks/validation";

export const generateMetadata = pageTitle("nav.priorities");

export default function PrioritiesPage({ searchParams }: PageProps<"/[lang]/dashboard/priorities">) {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<PrioritiesSkeleton />}>
        <PrioritiesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PrioritiesContent({ searchParams }: Pick<PageProps<"/[lang]/dashboard/priorities">, "searchParams">) {
  const t = await getT();
  const sp = await searchParams;
  const raw = (Array.isArray(sp.project) ? sp.project[0] : sp.project) ?? "";
  const { today, tasks, projects, dependencies, loadError } = await getDashboardData();
  const projectId = raw === "none" || (isUuid(raw) && projects.some((p) => p.id === raw)) ? raw : "";

  const inProject = projectId
    ? tasks.filter((t) => t.project_id === (projectId === "none" ? null : projectId))
    : tasks;
  // Score with every task's status so prerequisites in other projects still count.
  const statusById = new Map(tasks.map((t) => [t.id, t.status as string]));
  const open = withPriority(inProject, dependencies, today, statusById)
    .filter((t) => t.status !== "done")
    .sort(byPriority);

  const conflicts = conflictsForProject(tasks, dependencies, today, projectId).map((c) => toPanelConflict(c, t));
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.priorities")}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t("priorities.openCount", { count: open.length })}</p>
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      {/* key: a new project starts from fresh server results instead of the previous project's state */}
      <ConflictsPanel
        key={projectId || "all"}
        conflicts={conflicts}
        titles={taskTitles(tasks, conflicts)}
        projectId={projectId}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
      />

      <PriorityMatrix mode="urgency" matrix={urgencyMatrix(open, today)} show={5} />

      <PriorityTaskList tasks={open} today={today} projectNames={projectNames} />
    </>
  );
}
