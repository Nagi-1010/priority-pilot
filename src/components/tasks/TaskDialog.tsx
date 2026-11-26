"use client";

import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { TaskDetail, TaskFormOptions } from "@/lib/tasks/queries";
import { TaskForm } from "./TaskForm";

type TaskDialogProps = {
  options: TaskFormOptions;
  task?: TaskDetail;
  defaultProjectId?: string;
  /** Renders the trigger; call `open()` to show the form. */
  trigger: (open: () => void) => ReactNode;
};

/** "مهمة جديدة" / "تعديل المهمة" modal. */
export function TaskDialog({ options, task, defaultProjectId, trigger }: TaskDialogProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog
        open={open}
        onClose={close}
        title={task ? "تعديل المهمة" : "مهمة جديدة"}
        description={task ? undefined : "أضف المهمة بأثرها وجهدها وموعدها، وسنرتّبها لك."}
      >
        <TaskForm
          options={options}
          task={task}
          defaultProjectId={defaultProjectId}
          onSaved={close}
          onCancel={close}
        />
      </Dialog>
    </>
  );
}
