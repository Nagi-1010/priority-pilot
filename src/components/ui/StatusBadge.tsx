import { Badge, type BadgeTone } from "./Badge";

export type TaskStatus = "todo" | "in_progress" | "done";

const STATUS: Record<TaskStatus, { label: string; tone: BadgeTone }> = {
  todo: { label: "للتنفيذ", tone: "neutral" },
  in_progress: { label: "قيد التنفيذ", tone: "info" },
  done: { label: "منجزة", tone: "success" },
};

export function StatusBadge({ status, overdue = false }: { status: TaskStatus; overdue?: boolean }) {
  if (overdue && status !== "done") {
    return (
      <Badge tone="danger" dot>
        متأخرة
      </Badge>
    );
  }
  const s = STATUS[status];
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  );
}
