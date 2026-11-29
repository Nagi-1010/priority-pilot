"use client";

import { useRef, useState, useTransition } from "react";
import { Copy, Info, Sparkles } from "lucide-react";
import { summarizeWeekAction } from "@/app/[lang]/dashboard/ai-actions";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import type { ReportWeek } from "@/lib/reports/weekly";

/** «لخّص بالذكاء الاصطناعي»: Claude writes a short summary for management, only on click. */
export function WeeklySummary({ week }: { week: ReportWeek }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const [summary, setSummary] = useState<string>();
  const [notice, setNotice] = useState<string>();

  function run() {
    if (busy.current) return; // ignore repeat clicks before `pending` re-renders
    busy.current = true;
    setNotice(undefined);
    startTransition(async () => {
      try {
        const res = await summarizeWeekAction(week);
        if (res.ok) setSummary(res.summary);
        else setNotice(res.message);
      } catch {
        setNotice(t("ai.failure.error"));
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <div className="space-y-3">
      {summary && (
        <div className="rounded-lg bg-violet-500/5 p-4 ring-1 ring-violet-500/15">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t("reports.summaryBy")}
            </p>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(summary).then(() => toast(t("reports.copied")))}
              className="print:hidden inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {t("reports.copy")}
            </button>
          </div>
          <p data-summary className="mt-2 text-sm leading-7 whitespace-pre-line text-ink">
            {summary}
          </p>
        </div>
      )}

      {notice && (
        <p role="status" className="flex items-start gap-1.5 text-xs leading-5 text-ink-muted print:hidden">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      )}

      <Button variant="secondary" size="sm" className="print:hidden" onClick={run} disabled={pending} aria-busy={pending}>
        {pending ? <Spinner /> : <Sparkles className="size-4 text-violet-700" aria-hidden="true" />}
        {pending ? t("ai.analyzing") : summary ? t("reports.resummarize") : t("reports.summarize")}
      </Button>
    </div>
  );
}
