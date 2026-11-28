import { getT } from "@/i18n/server";
import Link from "next/link";
import { CalendarClock, Check, FolderKanban, GitMerge, ListOrdered, User } from "lucide-react";
import { ExplainPanel } from "@/components/ai/ExplainPanel";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTask } from "@/lib/dashboard/types";

type PriorityTaskListProps = { tasks: ScoredTask[]; today: string; projectNames: Map<string, string> };

/** Open tasks by score, each with its rule-based reasons and «اشرح بالذكاء الاصطناعي». */
export async function PriorityTaskList({ tasks, today, projectNames }: PriorityTaskListProps) {
  const t = await getT();
  return (
    <Card aria-labelledby="ranked-heading">
      <CardHeader
        id="ranked-heading"
        icon={ListOrdered}
        title={t("priorities.ranked")}
      />
      {tasks.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState compact icon={Check} title={t("priorities.empty")} />
        </div>
      ) : (
        <ol className="divide-y divide-line border-t border-line">
          {tasks.map((task, i) => {
            const overdue = task.due_date !== null && task.due_date < today;
            const project = task.project_id ? projectNames.get(task.project_id) : undefined;
            return (
              <li key={task.id} className="px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="tabular mt-0.5 w-5 shrink-0 text-center text-xs font-semibold text-ink-subtle">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                        className="text-sm font-medium text-ink hover:text-brand-700 hover:underline"
                      >
                        {task.title}
                      </Link>
                      <PriorityBadge level={task.priority.level} score={task.priority.score} />
                      {task.blocked && (
                        <span className="inline-flex items-center gap-1 text-xs text-warning-700">
                          <GitMerge className="size-3.5" aria-hidden="true" />
                          {t("priorities.waiting")}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                      {project && (
                        <span className="inline-flex items-center gap-1">
                          <FolderKanban className="size-3.5" aria-hidden="true" />
                          {project}
                        </span>
                      )}
                      <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger-700" : ""}`}>
                        <CalendarClock className="size-3.5" aria-hidden="true" />
                        {task.due_date ? t.cap(relativeDueLabel(task.due_date, today)) : t("tasks.noDueDate")}
                      </span>
                      {task.assignee_name && (
                        <span className="inline-flex items-center gap-1">
                          <User className="size-3.5" aria-hidden="true" />
                          {task.assignee_name}
                        </span>
                      )}
                    </div>
                    {task.priority.reasons.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {task.priority.reasons.map((r) => (
                          <li key={r.key} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-line">
                            {t(r)}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3">
                      <ExplainPanel
                        tone="light"
                        taskId={task.id}
                        savedReason={task.ai_reason}
                        savedScore={task.priority_score === null ? null : Math.round(Number(task.priority_score))}
                        currentScore={task.priority.score}
                      />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
