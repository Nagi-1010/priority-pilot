"use client";

import { useT } from "@/i18n/client";
import { Badge, type BadgeTone } from "./Badge";

export type TaskStatus = "todo" | "in_progress" | "done";

const TONE: Record<TaskStatus, BadgeTone> = { todo: "neutral", in_progress: "info", done: "success" };

export function StatusBadge({ status, overdue = false }: { status: TaskStatus; overdue?: boolean }) {
  const t = useT();
  if (overdue && status !== "done") {
    return (
      <Badge tone="danger" dot>
        {t("tasks.overdue")}
      </Badge>
    );
  }
  return (
    <Badge tone={TONE[status]} dot>
      {t(`tasks.status.${status}`)}
    </Badge>
  );
}
