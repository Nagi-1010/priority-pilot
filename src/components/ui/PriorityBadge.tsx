import type { PriorityLevel } from "@/lib/priority/score";
import { Badge, type BadgeTone } from "./Badge";

/** Badge tone (and `critical-*`… token family) for each computed priority level. */
export const PRIORITY_TONE: Record<PriorityLevel, "critical" | "high" | "medium" | "low"> = {
  حرجة: "critical",
  عالية: "high",
  متوسطة: "medium",
  منخفضة: "low",
};

/** Shows the level from `scoreTask()`; pass `score` to show the number too ("حرجة · 86"). */
export function PriorityBadge({ level, score }: { level: PriorityLevel; score?: number }) {
  return (
    <Badge tone={PRIORITY_TONE[level] as BadgeTone} dot>
      {level}
      {score !== undefined && <span className="tabular opacity-70">· {score}</span>}
    </Badge>
  );
}
