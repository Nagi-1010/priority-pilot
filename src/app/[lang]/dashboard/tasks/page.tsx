import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import { ListTodo, SearchX } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { TasksSkeleton } from "@/components/shell/PageSkeletons";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { SeedButton } from "@/components/tasks/SeedButton";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskList } from "@/components/tasks/TaskList";
import { getTaskFormOptions, getTasksPage, parseTaskFilters } from "@/lib/tasks/queries";

export const generateMetadata = pageTitle("nav.tasks");

export default function TasksPage({ searchParams }: PageProps<"/[lang]/dashboard/tasks">) {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TasksSkeleton />}>
        <TasksContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TasksContent({ searchParams }: Pick<PageProps<"/[lang]/dashboard/tasks">, "searchParams">) {
  const t = await getT();
  const filters = parseTaskFilters(await searchParams);
  const [{ tasks, projects, today, totalCount, loadError }, options] = await Promise.all([
    getTasksPage(filters),
    getTaskFormOptions(),
  ]);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const filtered = Boolean(filters.q || filters.project || filters.status);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.tasks")}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {filtered
              ? filters.q
                ? t("tasks.countMatching", { shown: tasks.length, total: totalCount, query: filters.q })
                : t("tasks.countFiltered", { shown: tasks.length, total: totalCount })
              : t("common.tasksCount", { count: totalCount })}
          </p>
        </div>
        <NewTaskButton options={options} />
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      {totalCount > 0 && <TaskFilters projects={options.projects} />}

      {totalCount === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={t("tasks.empty.title")}
          description={t("tasks.empty.description")}
          action={
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <NewTaskButton options={options} />
              <SeedButton />
            </div>
          }
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={t("tasks.noResults.title")}
          description={t("tasks.noResults.description")}
        />
      ) : (
        <TaskList tasks={tasks} today={today} projectNames={projectNames} options={options} />
      )}
    </>
  );
}
