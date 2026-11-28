"use client";

import { useT } from "@/i18n/client";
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
  const t = useT();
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
              <span className="hidden sm:inline">{t("tasks.new")}</span>
              <span className="sr-only sm:hidden">{t("tasks.new")}</span>
            </>
          ) : (
            t("tasks.new")
          )}
        </Button>
      )}
    />
  );
}

/** Placeholder while the form options stream in. */
export function NewTaskButtonFallback() {
  const t = useT();
  return (
    <Button size="sm" disabled className="shadow-brand" aria-label={t("tasks.new")}>
      <Plus className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">{t("tasks.new")}</span>
    </Button>
  );
}
