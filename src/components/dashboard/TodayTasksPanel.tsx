import { getT } from "@/i18n/server";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Coffee } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ScoredTask } from "@/lib/dashboard/types";
import { TaskRow } from "./TaskRow";

type Props = { tasks: ScoredTask[]; today: string; projectNames: Map<string, string> };

export async function TodayTasksPanel({ tasks, today, projectNames }: Props) {
  const t = await getT();
  return (
    <Card aria-labelledby="today-heading" className="flex flex-col">
      <CardHeader
        id="today-heading"
        icon={CalendarCheck}
        title={t("nav.today")}
        action={
          <Link
            href="/dashboard/today"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
          >
            {t("common.viewAll")}
            <ArrowLeft className="ltr:-scale-x-100 size-3.5" aria-hidden="true" />
          </Link>
        }
      />
      {tasks.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState
            icon={Coffee}
            title={t("dashboard.todayEmpty.title")}
            description={t("dashboard.todayEmpty.description")}
          />
        </div>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              projectName={task.project_id ? projectNames.get(task.project_id) : undefined}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
