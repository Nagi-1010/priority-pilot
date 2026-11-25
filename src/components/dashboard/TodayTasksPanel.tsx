import Link from "next/link";
import { ArrowLeft, CalendarCheck, Coffee } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DashboardTask } from "@/lib/dashboard/types";
import { TaskRow } from "./TaskRow";

const LIMIT = 6;

type Props = { tasks: DashboardTask[]; today: string; projectNames: Map<string, string> };

export function TodayTasksPanel({ tasks, today, projectNames }: Props) {
  const shown = tasks.slice(0, LIMIT);
  return (
    <Card aria-labelledby="today-heading" className="flex flex-col">
      <CardHeader
        id="today-heading"
        icon={CalendarCheck}
        title="مهام اليوم"
        description="المستحقة اليوم والمتأخرة، الأقدم موعدًا أولًا"
        action={
          <Link
            href="/dashboard/today"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            عرض الكل
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />
      {shown.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState
            icon={Coffee}
            title="لا مهام مستحقة اليوم"
            description="عندما تضيف مهامًا بمواعيد نهائية، ستظهر هنا مهام اليوم والمتأخر منها."
          />
        </div>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {shown.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              today={today}
              projectName={t.project_id ? projectNames.get(t.project_id) : undefined}
            />
          ))}
          {tasks.length > LIMIT && (
            <li className="px-5 py-2.5 text-center text-xs text-ink-subtle">و{tasks.length - LIMIT} مهام أخرى</li>
          )}
        </ul>
      )}
    </Card>
  );
}
