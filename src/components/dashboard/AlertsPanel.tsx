import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck, Sparkles, TriangleExclamationPoint } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTask } from "@/lib/dashboard/types";

const SHOW = 4;

/** Overdue tasks (real data) + a link to «تعارضات تحتاج انتباهك» below. */
type AlertsPanelProps = { overdue: ScoredTask[]; today: string; conflictsCount: number };

export function AlertsPanel({ overdue, today, conflictsCount }: AlertsPanelProps) {
  return (
    <Card aria-labelledby="alerts-heading" className="flex flex-col">
      <CardHeader
        id="alerts-heading"
        icon={TriangleExclamationPoint}
        title="تنبيهات وتعارضات"
        action={overdue.length > 0 ? <Badge tone="danger">{overdue.length}</Badge> : undefined}
      />
      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        {overdue.length === 0 ? (
          <EmptyState
            compact
            icon={ShieldCheck}
            title="لا تنبيهات الآن"
            description="لا توجد مهام متأخرة. سننبّهك هنا فور تجاوز أي مهمة موعدها."
          />
        ) : (
          <ul className="space-y-2">
            {overdue.slice(0, SHOW).map((t) => (
              <li
                key={t.id}
                className="flex items-start gap-2.5 rounded-xl border border-danger-200/70 bg-danger-50/60 px-3 py-2.5"
              >
                <Clock className="mt-0.5 size-4 shrink-0 text-danger-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{t.title}</p>
                  <p className="text-xs text-danger-700">{t.due_date && relativeDueLabel(t.due_date, today)}</p>
                </div>
              </li>
            ))}
            {overdue.length > SHOW && (
              <li className="text-center text-xs text-ink-subtle">+{overdue.length - SHOW} مهام متأخرة أخرى</li>
            )}
            <li>
              <Link
                href="/dashboard/alerts"
                className="inline-flex items-center gap-1 rounded text-xs font-medium text-brand-700 outline-none hover:text-brand-800 focus-visible:ring-2 focus-visible:ring-brand-200"
              >
                كل التنبيهات
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        )}

        <a
          href="#conflicts"
          className="mt-auto flex items-start gap-2.5 rounded-xl border border-dashed border-brand-200 bg-brand-50/50 px-3 py-2.5 hover:bg-brand-50"
        >
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
          <p className="text-xs leading-5 text-ink-muted">
            <span className="font-medium text-brand-700">
              {conflictsCount > 0 ? `${conflictsCount} تعارضات تحتاج انتباهك` : "لا تعارضات في الجدول"}
            </span>{" "}
            — تبعيات متضاربة، أيام مزدحمة، ومهام مهمة بلا موعد.
          </p>
        </a>
      </div>
    </Card>
  );
}
