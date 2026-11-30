"use client";

import { useT } from "@/i18n/client";
import type { PriorityLevel } from "@/lib/priority/score";
import { Badge, type BadgeTone } from "./Badge";

/** Badge tone (and `critical-*`… token family) for each computed priority level. */
export const PRIORITY_TONE: Record<PriorityLevel, "critical" | "high" | "medium" | "low"> = {
  critical: "critical",
  high: "high",
  medium: "medium",
  low: "low",
};

/** Shows the level from `scoreTask()`; pass `score` to show the number too ("حرجة · 86"). */
export function PriorityBadge({ level, score }: { level: PriorityLevel; score?: number }) {
  const t = useT();
  return (
    <Badge tone={PRIORITY_TONE[level] as BadgeTone} dot>
      {t(`priority.levels.${level}`)}
      {score !== undefined && <span className="tabular opacity-70">· {score}</span>}
    </Badge>
  );
}
