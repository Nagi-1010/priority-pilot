import { Suspense } from "react";
import Link from "next/link";
import { CalendarCheck, CircleCheck, Clock, Flame, type LucideIcon } from "lucide-react";
import { TaskRow } from "@/components/dashboard/TaskRow";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { getT, pageTitle } from "@/i18n/server";
import { getDashboardData } from "@/lib/dashboard/queries";
import { isTaskStatusTab, TASK_STATUS_TABS, taskStatusGroups, type TaskStatusTab } from "@/lib/dashboard/status";

export const generateMetadata = pageTitle("nav.status");

const ICONS: Record<TaskStatusTab, LucideIcon> = {
  overdue: Clock,
  today: CalendarCheck,
  critical: Flame,
  done: CircleCheck,
};

/** «حالة المهام»: one tab per status (?tab=overdue|today|critical|done), with the tasks in detail. */
export default function StatusPage({ searchParams }: PageProps<"/[lang]/dashboard/status">) {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<TodaySkeleton />}>
        <StatusContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function StatusContent({ searchParams }: Pick<PageProps<"/[lang]/dashboard/status">, "searchParams">) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const tab: TaskStatusTab = isTaskStatusTab(raw) ? raw : "overdue";

  const [t, { today, tasks, projects, dependencies, loadError }] = await Promise.all([getT(), getDashboardData()]);
  const groups = taskStatusGroups(tasks, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const list = groups[tab];

  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.status")}</h1>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}

      <nav aria-label={t("nav.status")} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line">
        {TASK_STATUS_TABS.map((key) => {
          const Icon = ICONS[key];
          const active = key === tab;
          return (
            <Link
              key={key}
              href={`/dashboard/status?tab=${key}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "border-brand-600 text-brand-700" : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {t(`status.tabs.${key}`)}
              <span
                className={`tabular rounded-full px-1.5 text-xs ${active ? "bg-brand-50 text-brand-700" : "bg-canvas text-ink-subtle"}`}
              >
                {groups[key].length}
              </span>
            </Link>
          );
        })}
      </nav>

      {list.length === 0 ? (
        <EmptyState icon={ICONS[tab]} title={t(`status.empty.${tab}`)} />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {list.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                projectName={task.project_id ? projectNames.get(task.project_id) : undefined}
              />
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
