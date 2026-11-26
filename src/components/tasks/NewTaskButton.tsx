"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { TaskFormOptions } from "@/lib/tasks/queries";
import { TaskDialog } from "./TaskDialog";

type NewTaskButtonProps = {
  options: TaskFormOptions;
  defaultProjectId?: string;
  variant?: "primary" | "secondary";
  /** Compact top-bar version: the label hides on small screens. */
  compact?: boolean;
};

export function NewTaskButton({ options, defaultProjectId, variant = "primary", compact = false }: NewTaskButtonProps) {
  return (
    <TaskDialog
      options={options}
      defaultProjectId={defaultProjectId}
      trigger={(open) => (
        <Button
          size="sm"
          variant={variant}
          onClick={open}
          className={variant === "primary" ? "shadow-brand" : ""}
        >
          <Plus className="size-4" aria-hidden="true" />
          {compact ? (
            <>
              <span className="hidden sm:inline">مهمة جديدة</span>
              <span className="sr-only sm:hidden">مهمة جديدة</span>
            </>
          ) : (
            "مهمة جديدة"
          )}
        </Button>
      )}
    />
  );
}

/** Placeholder while the form options stream in. */
export function NewTaskButtonFallback() {
  return (
    <Button size="sm" disabled className="shadow-brand" aria-label="مهمة جديدة">
      <Plus className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">مهمة جديدة</span>
    </Button>
  );
}
