import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ChartColumn, Sparkles, Target } from "lucide-react";
import { ExplainPanel } from "@/components/ai/ExplainPanel";
import { ConflictsPanel } from "@/components/dashboard/ConflictsPanel";
import { PrioritiesSkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, cardClasses } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { getT, pageTitle } from "@/i18n/server";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import { computeMetrics } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { detectConflicts, taskTitles, toPanelConflict } from "@/lib/priority/conflicts";

export const generateMetadata = pageTitle("nav.ai");

/**
 * «رؤية الذكاء الاصطناعي»: everything Claude does, in one place. The top task's explanation,
 * the conflicts with fixes, and the weekly report. Claude runs only on the buttons.
 */
export default function AiPage() {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<PrioritiesSkeleton />}>
        <AiContent />
      </Suspense>
    </div>
  );
}

async function AiContent() {
  const [t, { today, tasks, projects, dependencies, loadError }] = await Promise.all([getT(), getDashboardData()]);
  const top = computeMetrics(tasks, projects, dependencies, today).topTask;
  const conflicts = detectConflicts(tasks, dependencies, today).map((c) => toPanelConflict(c, t));
  const enabled = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight text-ink">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-on-brand shadow-brand">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          {t("nav.ai")}
        </h1>
        <Badge tone={enabled ? "success" : "neutral"} dot>
          {enabled ? t("ai.enabled") : t("ai.disabled")}
        </Badge>
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
      {!enabled && <p className="rounded-lg bg-brand-50/60 px-4 py-3 text-sm text-brand-800">{t("ai.insightNoKey")}</p>}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Card aria-labelledby="top-explain-heading" className="lg:col-span-2">
          <CardHeader id="top-explain-heading" icon={Target} title={t("hero.title")} />
          <div className="px-5 pb-5">
            {top ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/tasks?q=${encodeURIComponent(top.title)}`}
                    className="text-base font-semibold text-ink hover:text-brand-700 hover:underline"
                  >
                    {top.title}
                  </Link>
                  <PriorityBadge level={top.priority.level} score={top.priority.score} />
                  {top.due_date && (
                    <span className="text-xs text-ink-subtle">{t.cap(relativeDueLabel(top.due_date, today))}</span>
                  )}
                </div>
                {top.priority.reasons.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("priority.reasonsLabel")}>
                    {top.priority.reasons.map((r) => (
                      <li key={r.key} className="rounded-full bg-canvas px-2.5 py-1 text-xs text-ink-muted ring-1 ring-line">
                        {t(r)}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4">
                  <ExplainPanel
                    tone="light"
                    taskId={top.id}
                    savedReason={top.ai_reason}
                    savedScore={top.priority_score === null ? null : Math.round(Number(top.priority_score))}
                    currentScore={top.priority.score}
                  />
                </div>
              </>
            ) : (
              <EmptyState compact icon={Target} title={t("today.empty")} />
            )}
          </div>
        </Card>

        <Link
          href="/dashboard/reports"
          className={`${cardClasses(true)} flex flex-col p-5 outline-none focus-visible:ring-2 focus-visible:ring-brand-200 sm:p-6`}
        >
          <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <ChartColumn className="lift-icon size-4.5" aria-hidden="true" />
          </span>
          <span className="mt-4 text-[15px] font-semibold text-ink">{t("nav.weeklyReport")}</span>
          <span className="mt-1 text-xs text-ink-muted">{t("ai.reportHint")}</span>
          <span className="mt-auto flex justify-end pt-4">
            <ArrowLeft
              className="lift-icon size-4 text-ink-subtle transition-colors group-hover:text-brand-700 ltr:-scale-x-100"
              aria-hidden="true"
            />
          </span>
        </Link>
      </div>

      <ConflictsPanel conflicts={conflicts} titles={taskTitles(tasks, conflicts)} />
    </>
  );
}
