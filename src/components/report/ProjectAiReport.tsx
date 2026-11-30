"use client";

import { useRef, useState, useTransition } from "react";
import { Copy, Info, PartyPopper, RefreshCw, Sparkles } from "lucide-react";
import { generateProjectReportAction } from "@/app/[lang]/dashboard/ai-actions";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import type { SavedProjectReport } from "@/lib/reports/queries";

type Props = { projectId: string; saved: Pick<SavedProjectReport, "summary" | "locale" | "updated_at"> | null; complete: boolean };

/**
 * Claude's part of «تقرير المشروع»: «جهّز تقرير المشروع» (stands out when the project is complete), the saved
 * text, «إعادة التوليد». Only on click; on failure a calm notice and the computed report stays.
 */
export function ProjectAiReport({ projectId, saved, complete }: Props) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const [notice, setNotice] = useState<string>();

  function run() {
    if (busy.current) return;
    busy.current = true;
    setNotice(undefined);
    startTransition(async () => {
      try {
        const res = await generateProjectReportAction(projectId);
        if (res.ok) toast(t("report.ai.ready"));
        else setNotice(res.message);
      } catch {
        setNotice(t("ai.failure.error"));
      } finally {
        busy.current = false;
      }
    });
  }

  const label = pending ? t("ai.analyzing") : saved ? t("report.ai.regenerate") : t("report.ai.generate");
  const icon = pending ? <Spinner /> : saved ? <RefreshCw className="size-4" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />;
  const noticeLine = notice && (
    <p role="status" className="flex items-start gap-1.5 text-xs leading-5 text-ink-muted print:hidden">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {notice}
    </p>
  );

  if (!saved) {
    return (
      <section className="space-y-2 print:hidden">
        {complete ? (
          <div className="flex flex-col items-start gap-3 rounded-lg bg-success-50 p-4 ring-1 ring-success-200 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-success-700">
              <PartyPopper className="size-4 shrink-0" aria-hidden="true" />
              {t("report.ai.completeHint")}
            </p>
            <Button size="sm" onClick={run} disabled={pending} aria-busy={pending}>
              {icon}
              {label}
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="sm" onClick={run} disabled={pending} aria-busy={pending}>
            {pending ? <Spinner /> : <Sparkles className="size-4 text-violet-700" aria-hidden="true" />}
            {label}
          </Button>
        )}
        {noticeLine}
      </section>
    );
  }

  return (
    <section className="avoid-break space-y-2">
      <div className="rounded-lg bg-violet-500/5 p-4 ring-1 ring-violet-500/15 print:bg-transparent print:p-0 print:ring-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t("report.ai.by", { date: { date: saved.updated_at.slice(0, 10), format: "short" } })}
          </p>
          <div className="flex items-center gap-1 print:hidden">
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(saved.summary).then(() => toast(t("reports.copied")))}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {t("reports.copy")}
            </button>
            <button
              type="button"
              onClick={run}
              disabled={pending}
              aria-busy={pending}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-60 [&_svg]:size-3.5"
            >
              {icon}
              {label}
            </button>
          </div>
        </div>
        {saved.locale !== t.locale && <p className="mt-1 text-xs text-ink-subtle print:hidden">{t("report.ai.otherLanguage")}</p>}
        <p dir="auto" className="mt-2 text-sm leading-7 whitespace-pre-line text-ink">
          {saved.summary}
        </p>
      </div>
      {noticeLine}
    </section>
  );
}
