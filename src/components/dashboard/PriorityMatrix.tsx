import Link from "next/link";
import { Grid2x2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import type { ScoredTask } from "@/lib/dashboard/types";
import { HIGH_IMPACT_MIN, LOW_EFFORT_MAX } from "@/lib/dashboard/metrics";

type QuadrantDef = { key: string; title: string; hint: string; box: string; dot: string; count: string };

const TONES = {
  critical: { box: "bg-critical-50/70 ring-critical-200/70", dot: "bg-critical-500", count: "bg-critical-600 text-on-brand" },
  brand: { box: "bg-brand-50/80 ring-brand-200/70", dot: "bg-brand-500", count: "bg-brand-600 text-on-brand" },
  warning: { box: "bg-warning-50/80 ring-warning-200/70", dot: "bg-warning-500", count: "bg-warning-600 text-on-brand" },
  low: { box: "bg-low-50 ring-low-200", dot: "bg-low-500", count: "bg-low-600 text-on-brand" },
};

/** Each mode: column labels (start → end in RTL) and quadrants in reading order. */
const MODES = {
  effort: {
    title: "مصفوفة الأولويات",
    description: `أثر عالٍ: ${HIGH_IMPACT_MIN} فأكثر · جهد قليل: ${LOW_EFFORT_MAX} فأقل (من 5)`,
    columns: ["جهد قليل", "جهد كبير"],
    quadrants: [
      { key: "quick", title: "مكاسب سريعة", hint: "أثر عالٍ بجهد قليل — ابدأ بها", ...TONES.critical },
      { key: "major", title: "مهام كبرى", hint: "أثر عالٍ بجهد كبير — خطّط لها", ...TONES.brand },
      { key: "fill", title: "مهام خفيفة", hint: "أثر أقل بجهد قليل — في أوقات الفراغ", ...TONES.warning },
      { key: "thankless", title: "أعد تقييمها", hint: "أثر أقل بجهد كبير — أجّلها أو فوّضها", ...TONES.low },
    ],
  },
  urgency: {
    title: "مصفوفة الأثر × الإلحاح",
    description: `أثر عالٍ: ${HIGH_IMPACT_MIN} فأكثر من 5 · عاجلة: متأخرة أو مستحقة خلال 7 أيام`,
    columns: ["عاجلة", "غير عاجلة"],
    quadrants: [
      { key: "do", title: "نفّذها الآن", hint: "أثر عالٍ وموعد قريب", ...TONES.critical },
      { key: "plan", title: "خطّط لها", hint: "أثر عالٍ وموعد بعيد أو غير محدد", ...TONES.brand },
      { key: "squeeze", title: "أنجزها بسرعة أو فوّضها", hint: "أثر أقل لكن موعدها قريب", ...TONES.warning },
      { key: "later", title: "لاحقًا", hint: "أثر أقل وموعد بعيد", ...TONES.low },
    ],
  },
} satisfies Record<string, { title: string; description: string; columns: string[]; quadrants: QuadrantDef[] }>;

type PriorityMatrixProps = {
  matrix: Record<string, ScoredTask[]>;
  /** "effort" = impact × effort (dashboard), "urgency" = impact × urgency (الأولويات). */
  mode?: keyof typeof MODES;
  /** Tasks shown per quadrant before "+N أخرى". */
  show?: number;
};

/** 2×2 matrix of open tasks (highest score first). In RTL the first column sits on the right. */
export function PriorityMatrix({ matrix, mode = "effort", show = 3 }: PriorityMatrixProps) {
  const m = MODES[mode];
  return (
    <Card aria-labelledby={`matrix-${mode}-heading`}>
      <CardHeader id={`matrix-${mode}-heading`} icon={Grid2x2} title={m.title} description={m.description} />
      <div className="px-5 pb-5">
        <div className="mb-2 grid grid-cols-2 gap-3 text-center text-[11px] font-semibold tracking-wide text-ink-subtle">
          {m.columns.map((c) => (
            <span key={c}>{c}</span>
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
                      {q.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{q.hint}</p>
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
                  <p className="mt-auto pt-4 text-xs text-ink-subtle">لا مهام هنا</p>
                ) : (
                  <ul className="mt-3 space-y-1.5">
                    {tasks.slice(0, show).map((t) => (
                      <li key={t.id}>
                        <Link
                          href={`/dashboard/tasks?q=${encodeURIComponent(t.title)}`}
                          className="block truncate rounded-md bg-surface/80 px-2 py-1 text-xs text-ink shadow-[0_1px_0_rgb(15_23_42/0.04)] hover:bg-surface hover:text-brand-700"
                        >
                          {t.title}
                        </Link>
                      </li>
                    ))}
                    {tasks.length > show && (
                      <li className="px-2 text-[11px] text-ink-subtle">+{tasks.length - show} أخرى</li>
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
