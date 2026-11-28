"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCheck, ShieldCheck } from "lucide-react";
import { dismissAlerts } from "@/app/dashboard/actions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";
import { ALERT_LABELS, alertsCountLabel, groupBySeverity, type TaskAlert } from "@/lib/alerts/alerts";
import { formatShortDate } from "@/lib/dashboard/dates";
import { ALERT_ICONS, SEVERITY_STYLE } from "./alertStyle";

type AlertsBoardProps = {
  /** Not-yet-reviewed alerts, already sorted by `computeAlerts()`. */
  alerts: TaskAlert[];
  reviewedCount: number;
};

/** «التنبيهات»: grouped by severity; «تمت المراجعة» hides an alert at once (optimistic). */
export function AlertsBoard({ alerts, reviewedCount }: AlertsBoardProps) {
  const [hidden, hide] = useOptimistic(new Set<string>(), (set, keys: string[]) => new Set([...set, ...keys]));
  const [, startTransition] = useTransition();
  const visible = alerts.filter((a) => !hidden.has(a.key));

  function review(keys: string[], message: string) {
    startTransition(async () => {
      hide(keys);
      const res = await dismissAlerts(keys);
      toast(res.error ?? message, res.error ? "error" : "success");
    });
  }

  if (visible.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="لا تنبيهات تحتاج مراجعتك"
        description={
          reviewedCount > 0
            ? `راجعت ${alertsCountLabel(reviewedCount)}. يعود التنبيه تلقائيًا إذا تغيّر موعد مهمته.`
            : "لا مهام متأخرة أو مستحقة قريبًا، ولا تعارضات عالية الخطورة. سننبّهك هنا فور ظهور أي منها."
        }
      />
    );
  }

  const groups = groupBySeverity(visible);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-card">
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted" aria-label="ملخص التنبيهات">
          {groups.map((g) => (
            <li key={g.severity} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${SEVERITY_STYLE[g.severity].dot}`} aria-hidden="true" />
              {SEVERITY_STYLE[g.severity].heading}
              <span className="tabular font-semibold text-ink">{g.alerts.length}</span>
            </li>
          ))}
        </ul>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => review(visible.map((a) => a.key), `تمت مراجعة ${alertsCountLabel(visible.length)}`)}
        >
          <CheckCheck className="size-4" aria-hidden="true" />
          مراجعة الكل
        </Button>
      </div>

      {groups.map((g) => (
        <section key={g.severity} aria-labelledby={`alerts-${g.severity}`}>
          <h2 id={`alerts-${g.severity}`} className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <span className={`size-2 rounded-full ${SEVERITY_STYLE[g.severity].dot}`} aria-hidden="true" />
            {SEVERITY_STYLE[g.severity].heading}
            <Badge tone={SEVERITY_STYLE[g.severity].tone}>
              <span className="tabular">{g.alerts.length}</span>
            </Badge>
          </h2>
          <ul className="space-y-2">
            {g.alerts.map((a) => (
              <AlertItem key={a.key} alert={a} onReview={() => review([a.key], "تمت مراجعة التنبيه")} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function AlertItem({ alert, onReview }: { alert: TaskAlert; onReview: () => void }) {
  const Icon = ALERT_ICONS[alert.type];
  const style = SEVERITY_STYLE[alert.severity];
  const showDate = alert.type !== "conflict" && alert.date;

  return (
    <li className="flex animate-fade-in flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 shadow-card transition-[box-shadow,border-color] hover:border-line-strong hover:shadow-card-hover sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${style.icon}`}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={style.tone}>{ALERT_LABELS[alert.type]}</Badge>
            {showDate && <span className="tabular text-xs text-ink-subtle">{formatShortDate(alert.date!)}</span>}
          </div>
          <p className="mt-1.5 text-sm leading-6 text-ink">{alert.message_ar}</p>
          <Link
            href={alert.href}
            className="mt-1 inline-flex items-center gap-1 rounded text-xs font-medium text-brand-700 outline-none hover:text-brand-800 focus-visible:ring-2 focus-visible:ring-brand-200"
          >
            افتح المهمة
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onReview}
        aria-label={`تمت المراجعة: ${alert.task_title}`}
        className="self-end sm:self-auto"
      >
        <Check className="size-4" aria-hidden="true" />
        تمت المراجعة
      </Button>
    </li>
  );
}
