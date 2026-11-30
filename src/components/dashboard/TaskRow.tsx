import { getT } from "@/i18n/server";
import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTask } from "@/lib/dashboard/types";

type TaskRowProps = { task: ScoredTask; today: string; projectName?: string };

/** Compact task line used in dashboard lists. */
export async function TaskRow({ task, today, projectName }: TaskRowProps) {
  const t = await getT();
  const done = task.status === "done";
  const overdue = !done && task.due_date !== null && task.due_date < today;
  return (
    <li>
      <Link
        href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
        className="flex items-center gap-3 px-5 py-3 transition-colors outline-none hover:bg-surface-muted focus-visible:bg-surface-muted"
      >
      <PriorityBadge level={task.priority.level} score={task.priority.score} />
      <div className="min-w-0 flex-1">
        <p dir="auto" className={`auto-dir truncate text-sm font-medium ${done ? "text-ink-subtle line-through" : "text-ink"}`}>{task.title}</p>
        {projectName && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle">
            <FolderKanban className="size-3 shrink-0" aria-hidden="true" />
            <span dir="auto" className="auto-dir min-w-0 truncate">
              {projectName}
            </span>
          </p>
        )}
      </div>
      {task.due_date && !done && (
        <span className={`shrink-0 text-xs font-medium ${overdue ? "text-danger-700" : "text-ink-muted"}`}>
          {t.cap(relativeDueLabel(task.due_date, today))}
        </span>
      )}
      {task.assignee_name && <Avatar name={task.assignee_name} size="xs" />}
      </Link>
    </li>
  );
}
