import type { Metadata } from "next";
import { Suspense } from "react";
import { ListTodo, SearchX } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { NewTaskButton } from "@/components/tasks/NewTaskButton";
import { SeedButton } from "@/components/tasks/SeedButton";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskList } from "@/components/tasks/TaskList";
import { getTaskFormOptions, getTasksPage, parseTaskFilters } from "@/lib/tasks/queries";

export const metadata: Metadata = { title: "كل المهام" };

export default function TasksPage({ searchParams }: PageProps<"/dashboard/tasks">) {
  return (
    <div className="animate-fade-in space-y-5">
      <Suspense fallback={<TasksSkeleton />}>
        <TasksContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TasksContent({ searchParams }: Pick<PageProps<"/dashboard/tasks">, "searchParams">) {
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
          <h1 className="text-xl font-semibold tracking-tight text-ink">كل المهام</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {filtered ? (
              <>
                <span className="tabular">{tasks.length}</span> من <span className="tabular">{totalCount}</span> مهمة
                {filters.q && <> تطابق «{filters.q}»</>}
              </>
            ) : (
              <>
                <span className="tabular">{totalCount}</span> مهمة، {filters.sort === "due" ? "الأقرب موعدًا أولًا" : "الأعلى أولوية أولًا"}
              </>
            )}
          </p>
        </div>
        <NewTaskButton options={options} />
      </header>

      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}

      {totalCount > 0 && <TaskFilters projects={options.projects} />}

      {totalCount === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="لا مهام بعد"
          description="أضف مهمتك الأولى بأثرها وموعدها، أو جرّب التطبيق ببيانات مشروع تجريبي."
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
          title="لا نتائج مطابقة"
          description="جرّب كلمات بحث أخرى أو امسح عوامل التصفية."
        />
      ) : (
        <TaskList tasks={tasks} today={today} projectNames={projectNames} options={options} />
      )}
    </>
  );
}

function TasksSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="جارٍ تحميل المهام">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className="space-y-px overflow-hidden rounded-2xl border border-line">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}
