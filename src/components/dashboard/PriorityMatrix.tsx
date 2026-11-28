import { getT } from "@/i18n/server";
import type { MessageKey } from "@/i18n/translate";
import Link from "next/link";
import { Grid2x2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import type { ScoredTask } from "@/lib/dashboard/types";
import { HIGH_IMPACT_MIN, LOW_EFFORT_MAX } from "@/lib/dashboard/metrics";

type QuadrantDef = { key: string; box: string; dot: string; count: string };

const TONES = {
  critical: { box: "bg-critical-50/70 ring-critical-200/70", dot: "bg-critical-500", count: "bg-critical-600 text-on-brand" },
  brand: { box: "bg-brand-50/80 ring-brand-200/70", dot: "bg-brand-500", count: "bg-brand-600 text-on-brand" },
  warning: { box: "bg-warning-50/80 ring-warning-200/70", dot: "bg-warning-500", count: "bg-warning-600 text-on-brand" },
  low: { box: "bg-low-50 ring-low-200", dot: "bg-low-500", count: "bg-low-600 text-on-brand" },
};

/** Each mode: columns (start → end) and quadrants in reading order; text in `matrix.<mode>.*`. */
const MODES = {
  effort: {
    columns: ["lowEffort", "highEffort"],
    quadrants: [
      { key: "quick", ...TONES.critical },
      { key: "major", ...TONES.brand },
      { key: "fill", ...TONES.warning },
      { key: "thankless", ...TONES.low },
    ],
  },
  urgency: {
    columns: ["urgent", "notUrgent"],
    quadrants: [
      { key: "do", ...TONES.critical },
      { key: "plan", ...TONES.brand },
      { key: "squeeze", ...TONES.warning },
      { key: "later", ...TONES.low },
    ],
  },
} satisfies Record<string, { columns: string[]; quadrants: QuadrantDef[] }>;

type PriorityMatrixProps = {
  matrix: Record<string, ScoredTask[]>;
  /** "effort" = impact × effort (dashboard), "urgency" = impact × urgency (الأولويات). */
  mode?: keyof typeof MODES;
  /** Tasks shown per quadrant before "+N more". */
  show?: number;
};

/** 2×2 matrix of open tasks (highest score first). The first column sits on the start side. */
export async function PriorityMatrix({ matrix, mode = "effort", show = 3 }: PriorityMatrixProps) {
  const t = await getT();
  const m = MODES[mode];
  const k = (key: string) => `matrix.${mode}.${key}` as MessageKey;
  return (
    <Card aria-labelledby={`matrix-${mode}-heading`}>
      <CardHeader
        id={`matrix-${mode}-heading`}
        icon={Grid2x2}
        title={t(k("title"))}
        description={t(k("description"), { impact: HIGH_IMPACT_MIN, effort: LOW_EFFORT_MAX })}
      />
      <div className="px-5 pb-5">
        <div className="mb-2 grid grid-cols-2 gap-3 text-center text-[11px] font-semibold tracking-wide text-ink-subtle">
          {m.columns.map((c) => (
            <span key={c}>{t(k(`columns.${c}`))}</span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {m.quadrants.map((q) => {
            const tasks = matrix[q.key] ?? [];
            return (
              <div key={q.key} className={`flex min-h-36 flex-col rounded-xl p-3.5 ring-1 ring-inset ${q.box}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <span className={`size-2 shrink-0 rounded-full ${q.dot}`} aria-hidden="true" />
                      {t(k(`${q.key}.title`))}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{t(k(`${q.key}.hint`))}</p>
                  </div>
                  <span
                    className={`tabular grid h-6 min-w-6 shrink-0 place-items-center rounded-md px-1.5 text-xs font-semibold ${
                      tasks.length ? q.count : "bg-surface text-ink-subtle ring-1 ring-line"
                    }`}
                  >
                    {tasks.length}
                  </span>
                </div>
                {tasks.length === 0 ? (
                  <p className="mt-auto pt-4 text-xs text-ink-subtle">{t("matrix.empty")}</p>
                ) : (
                  <ul className="mt-3 space-y-1.5">
                    {tasks.slice(0, show).map((task) => (
                      <li key={task.id}>
                        <Link
                          href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                          className="block truncate rounded-md bg-surface/80 px-2 py-1 text-xs text-ink shadow-card hover:bg-surface hover:text-brand-700"
                        >
                          {task.title}
                        </Link>
                      </li>
                    ))}
                    {tasks.length > show && (
                      <li className="px-2 text-[11px] text-ink-subtle">{t("common.more", { count: tasks.length - show })}</li>
                    )}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
