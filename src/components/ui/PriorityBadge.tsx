import { Badge, type BadgeTone } from "./Badge";

export type PriorityLevel = "critical" | "high" | "medium" | "low";

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: "حرج",
  high: "عالٍ",
  medium: "متوسط",
  low: "منخفض",
};

/** Maps a task's impact (1–5) to a priority level. */
export function priorityFromImpact(impact: number): PriorityLevel {
  if (impact >= 5) return "critical";
  if (impact === 4) return "high";
  if (impact === 3) return "medium";
  return "low";
}

export function PriorityBadge({ impact }: { impact: number }) {
  const level = priorityFromImpact(impact);
  return (
    <Badge tone={level as BadgeTone} dot>
      {PRIORITY_LABELS[level]}
    </Badge>
  );
}
