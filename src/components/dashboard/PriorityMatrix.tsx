import { Grid2x2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import type { DashboardMetrics, Quadrant } from "@/lib/dashboard/metrics";
import { IMPORTANT_MIN_IMPACT, URGENT_WITHIN_DAYS } from "@/lib/dashboard/metrics";

const QUADRANTS: { key: Quadrant; title: string; hint: string; box: string; dot: string; count: string }[] = [
  {
    key: "do",
    title: "عاجل ومهم",
    hint: "نفّذها الآن",
    box: "bg-critical-50/70 ring-critical-200/70",
    dot: "bg-critical-500",
    count: "bg-critical-600 text-white",
  },
  {
    key: "plan",
    title: "مهم غير عاجل",
    hint: "خطّط لها وحدّد موعدًا",
    box: "bg-brand-50/80 ring-brand-200/70",
    dot: "bg-brand-500",
    count: "bg-brand-600 text-white",
  },
  {
    key: "expedite",
    title: "عاجل أقل أهمية",
    hint: "أنجزها بسرعة أو فوّضها",
    box: "bg-warning-50/80 ring-warning-200/70",
    dot: "bg-warning-500",
    count: "bg-warning-600 text-white",
  },
  {
    key: "later",
    title: "لاحقًا",
    hint: "أجّلها أو أعد تقييمها",
    box: "bg-low-50 ring-low-200",
    dot: "bg-low-500",
    count: "bg-low-600 text-white",
  },
];

const SHOW = 3;

/** 2×2 impact × urgency matrix. In RTL the urgent column sits on the right. */
export function PriorityMatrix({ matrix }: { matrix: DashboardMetrics["matrix"] }) {
  return (
    <Card aria-labelledby="matrix-heading">
      <CardHeader
        id="matrix-heading"
        icon={Grid2x2}
        title="مصفوفة الأولويات"
        description={`مهم: أثر ${IMPORTANT_MIN_IMPACT} فأكثر · عاجل: مستحق خلال ${URGENT_WITHIN_DAYS} أيام`}
      />
      <div className="px-5 pb-5">
        <div className="mb-2 grid grid-cols-2 gap-3 text-center text-[11px] font-semibold tracking-wide text-ink-subtle">
          <span>عاجل</span>
          <span>غير عاجل</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {QUADRANTS.map((q) => {
            const tasks = matrix[q.key];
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
                    {tasks.slice(0, SHOW).map((t) => (
                      <li
                        key={t.id}
                        className="truncate rounded-md bg-surface/80 px-2 py-1 text-xs text-ink shadow-[0_1px_0_rgb(15_23_42/0.04)]"
                      >
                        {t.title}
                      </li>
                    ))}
                    {tasks.length > SHOW && (
                      <li className="px-2 text-[11px] text-ink-subtle">+{tasks.length - SHOW} أخرى</li>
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
