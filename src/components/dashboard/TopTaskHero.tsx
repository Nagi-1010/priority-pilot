import Link from "next/link";
import { ArrowLeft, CalendarClock, FolderKanban, User, Zap } from "lucide-react";
import { ExplainPanel } from "@/components/ai/ExplainPanel";
import { getT } from "@/i18n/server";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTask } from "@/lib/dashboard/types";

/** How many rule-based reasons show as chips (strongest first). */
const REASONS = 3;

/** The due line already says "overdue / today / in 3 days", so those reasons don't repeat as chips. */
const DUE_REASONS = new Set([
  "priority.reasons.overdue",
  "priority.reasons.dueToday",
  "priority.reasons.dueTomorrow",
  "priority.reasons.dueIn",
]);

/** Level dot on the brand gradient (solid 500 fills read in both themes). */
const LEVEL_DOT = {
  critical: "bg-critical-500",
  high: "bg-high-500",
  medium: "bg-medium-500",
  low: "bg-low-500",
} as const;

type TopTaskHeroProps = { task?: ScoredTask; projectName?: string; today: string };

/**
 * «المهمة الأعلى أثرًا الآن»: the highest-scoring open task that isn't waiting on another one.
 * Title, score, due date and assignee, short reasons as chips, «اشرح بالذكاء الاصطناعي», details.
 */
export async function TopTaskHero({ task, projectName, today }: TopTaskHeroProps) {
  const t = await getT();
  const overdue = task?.due_date != null && task.due_date < today;
  const reasons = (task?.priority.reasons ?? []).filter((r) => !(task?.due_date && DUE_REASONS.has(r.key)));
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative h-full overflow-hidden rounded-xl bg-gradient-to-bl from-brand-600 via-brand-700 to-brand-900 p-6 text-on-brand shadow-card sm:p-7 dark:via-brand-600 dark:to-violet-600"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 size-72 rounded-full border border-on-brand/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 start-1/3 size-56 rounded-full bg-violet-500/30 blur-3xl" />

      <div className="relative">
        <h2 id="hero-heading" className="inline-flex items-center gap-1.5 text-xs font-medium text-on-brand/75">
          <Zap className="size-3.5" aria-hidden="true" />
          {t("hero.title")}
        </h2>

        {task ? (
          <>
            <div className="mt-3 flex items-start justify-between gap-3">
              <p className="text-xl leading-8 font-semibold tracking-tight sm:text-2xl sm:leading-9">{task.title}</p>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-on-brand/15 px-2.5 py-1 text-xs font-semibold text-on-brand ring-1 ring-on-brand/25">
                <span aria-hidden="true" className={`size-2 rounded-full ring-1 ring-on-brand/60 ${LEVEL_DOT[task.priority.level]}`} />
                {t(`priority.levels.${task.priority.level}`)}
                <span className="tabular opacity-80">· {task.priority.score}</span>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-brand/80">
              {task.due_date && (
                <span className={`inline-flex items-center gap-1.5 ${overdue ? "font-semibold text-on-brand" : ""}`}>
                  <CalendarClock className="size-4" aria-hidden="true" />
                  {t.cap(relativeDueLabel(task.due_date, today))}
                </span>
              )}
              {task.assignee_name && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="size-4" aria-hidden="true" />
                  {task.assignee_name}
                </span>
              )}
              {projectName && (
                <span className="inline-flex items-center gap-1.5">
                  <FolderKanban className="size-4" aria-hidden="true" />
                  {projectName}
                </span>
              )}
            </div>

            {reasons.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t("priority.reasonsLabel")}>
                {reasons.slice(0, REASONS).map((r) => (
                  <li
                    key={r.key}
                    className="rounded-full bg-on-brand/12 px-2.5 py-1 text-xs font-medium text-on-brand ring-1 ring-on-brand/15"
                  >
                    {t(r)}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <ExplainPanel
                  key={task.id}
                  taskId={task.id}
                  savedReason={task.ai_reason}
                  savedScore={task.priority_score === null ? null : Math.round(Number(task.priority_score))}
                  currentScore={task.priority.score}
                />
              </div>
              <Link
                href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-on-brand/90 hover:text-on-brand hover:underline"
              >
                {t("common.details")}
                <ArrowLeft className="size-4 ltr:-scale-x-100" aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : (
          <p className="mt-3 max-w-lg text-sm leading-6 text-on-brand/85">{t("hero.empty")}</p>
        )}
      </div>
    </section>
  );
}
