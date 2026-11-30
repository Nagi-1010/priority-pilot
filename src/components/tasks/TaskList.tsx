import { getT } from "@/i18n/server";
import { CalendarDays, FolderKanban, GitMerge, OctagonAlert } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTaskDetail, TaskFormOptions } from "@/lib/tasks/queries";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StatusSelect, TaskRowButtons } from "./TaskActions";

type TaskListProps = {
  tasks: ScoredTaskDetail[];
  today: string;
  projectNames: Map<string, string>;
  options: TaskFormOptions;
  /** Viewers and commenters of a shared project: no edit, delete or status change. */
  readOnly?: boolean;
};

const COLS = "lg:grid lg:grid-cols-[minmax(0,1fr)_10rem_9rem_8.5rem_8.5rem_5rem] lg:items-center lg:gap-4";

/** «كل المهام»: a table on large screens, stacked cards on small ones. */
export async function TaskList({ tasks, today, projectNames, options, readOnly = false }: TaskListProps) {
  const t = await getT();
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div
        className={`hidden border-b border-line bg-surface-muted px-5 py-2.5 text-xs font-medium text-ink-subtle ${COLS}`}
        aria-hidden="true"
      >
        <span>{t("tasks.columns.task")}</span>
        <span>{t("tasks.fields.project")}</span>
        <span>{t("tasks.fields.assignee")}</span>
        <span>{t("tasks.columns.due")}</span>
        <span>{t("tasks.fields.status")}</span>
        <span className="sr-only">{t("tasks.columns.actions")}</span>
      </div>
      <ul className="divide-y divide-line">
        {tasks.map((task) => (
          <TaskListRow
            key={task.id}
            task={task}
            today={today}
            projectName={task.project_id ? projectNames.get(task.project_id) : undefined}
            options={options}
            readOnly={readOnly}
          />
        ))}
      </ul>
    </div>
  );
}

async function TaskListRow({
  task,
  today,
  projectName,
  options,
  readOnly,
}: {
  task: ScoredTaskDetail;
  today: string;
  projectName?: string;
  options: TaskFormOptions;
  readOnly: boolean;
}) {
  const t = await getT();
  const done = task.status === "done";
  const overdue = !done && task.due_date !== null && task.due_date < today;

  return (
    <li className={`relative px-5 py-4 transition-colors hover:bg-surface-muted/60 lg:py-3 ${COLS}`}>
      {/* Title + badges */}
      <div className="flex min-w-0 items-start gap-3">
        <PriorityBadge level={task.priority.level} score={task.priority.score} />
        <div className="min-w-0 flex-1">
          <p className={`line-clamp-2 text-sm font-medium lg:line-clamp-1 ${done ? "text-ink-subtle line-through" : "text-ink"}`}>
            {task.title}
          </p>
          {(task.blocks_others || task.depends_on.length > 0 || task.description) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-subtle">
              {task.blocks_others && (
                <span className="inline-flex items-center gap-1 text-high-700">
                  <OctagonAlert className="size-3.5" aria-hidden="true" />
                  {t("tasks.fields.blocksOthers")}
                </span>
              )}
              {task.depends_on.length > 0 && (
                <span className={`inline-flex items-center gap-1 ${task.blocked && !done ? "text-warning-700" : ""}`}>
                  <GitMerge className="size-3.5" aria-hidden="true" />
                  {t("tasks.dependsOnCount", { count: task.depends_on.length })}
                </span>
              )}
              {task.description && <span className="hidden truncate xl:inline">{task.description}</span>}
            </div>
          )}
        </div>
        {!readOnly && (
          <div className="lg:hidden">
            <TaskRowButtons task={task} options={options} />
          </div>
        )}
      </div>

      {/* Project */}
      <p className="mt-3 flex min-w-0 items-center gap-1.5 text-xs text-ink-muted lg:mt-0">
        <FolderKanban className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
        <span className="truncate">{projectName ?? t("tasks.filters.noProject")}</span>
      </p>

      {/* Assignee */}
      <div className="mt-2 flex min-w-0 items-center gap-2 lg:mt-0">
        {task.assignee_name ? (
          <>
            <Avatar name={task.assignee_name} size="xs" />
            <span className="truncate text-xs text-ink-muted">{task.assignee_name}</span>
          </>
        ) : (
          <span className="text-xs text-ink-subtle">{t("tasks.unassigned")}</span>
        )}
      </div>

      {/* Due date */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 lg:mt-0">
        {task.due_date ? (
          <>
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden="true" />
              {t.date(task.due_date)}
            </span>
            {overdue ? (
              <Badge tone="danger" dot>
                {t("tasks.overdue")}
              </Badge>
            ) : (
              !done && <span className="text-[11px] text-ink-subtle">{t.cap(relativeDueLabel(task.due_date, today))}</span>
            )}
          </>
        ) : (
          <span className="text-xs text-ink-subtle">{t("tasks.noDueDate")}</span>
        )}
      </div>

      {/* Status */}
      <div className="mt-3 lg:mt-0">
        {readOnly ? (
          <StatusBadge status={task.status} overdue={overdue} />
        ) : (
          <StatusSelect key={task.status} task={task} />
        )}
      </div>

      <div className="hidden justify-end lg:flex">{!readOnly && <TaskRowButtons task={task} options={options} />}</div>
    </li>
  );
}
