"use client";

import type { Msg } from "@/i18n/translate";
import { useT } from "@/i18n/client";
import { useOptimistic, useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteTask, setTaskStatus } from "@/app/[lang]/dashboard/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import type { TaskStatus } from "@/components/ui/StatusBadge";
import type { TaskDetail, TaskFormOptions } from "@/lib/tasks/queries";
import { STATUS_LABELS, TASK_STATUSES } from "@/lib/tasks/validation";
import { TaskDialog } from "./TaskDialog";

/** Quick status change. Optimistic, so the select doesn't jump back while the server saves. */
export function StatusSelect({ task }: { task: Pick<TaskDetail, "id" | "title" | "status"> }) {
  const t = useT();
  const [status, setOptimistic] = useOptimistic<TaskStatus>(task.status);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<Msg>();

  return (
    <div>
      <Select
        name={`status-${task.id}`}
        aria-label={t("tasks.statusOf", { title: task.title })}
        size="sm"
        value={status}
        disabled={pending}
        className="min-w-32"
        onChange={(e) => {
          const next = e.target.value as TaskStatus;
          startTransition(async () => {
            setOptimistic(next);
            const res = await setTaskStatus(task.id, next);
            setError(res.error);
            if (!res.error) toast(t("toasts.statusNow", { status: t(STATUS_LABELS[next]) }));
          });
        }}
      >
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(STATUS_LABELS[s])}
          </option>
        ))}
      </Select>
      {error && (
        <p role="alert" className="mt-1 text-xs text-danger-700">
          {t(error)}
        </p>
      )}
    </div>
  );
}

/** Edit + delete buttons for one task row. */
export function TaskRowButtons({ task, options }: { task: TaskDetail; options: TaskFormOptions }) {
  const t = useT();
  return (
    <div className="flex items-center gap-0.5">
      <TaskDialog
        options={options}
        task={task}
        trigger={(open) => (
          <IconButton label={t("tasks.edit")} onClick={open}>
            <Pencil className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
      <ConfirmDialog
        title={t("tasks.deleteConfirm.title")}
        message={t("tasks.deleteConfirm.message", { title: task.title })}
        confirmLabel={t("tasks.delete")}
        successMessage={t("toasts.taskDeleted")}
        onConfirm={() => deleteTask(task.id)}
        trigger={(open) => (
          <IconButton label={t("tasks.delete")} onClick={open} className="hover:bg-danger-50 hover:text-danger-700">
            <Trash2 className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
    </div>
  );
}
