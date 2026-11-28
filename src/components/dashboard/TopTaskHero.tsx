import { getT } from "@/i18n/server";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Check, FolderKanban, GitMerge, Gauge, Target, User, Zap } from "lucide-react";
import { ExplainPanel } from "@/components/ai/ExplainPanel";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { ScoredTask } from "@/lib/dashboard/types";

const FACTORS = [
  { key: "impact", icon: Target },
  { key: "urgency", icon: CalendarClock },
  { key: "effort", icon: Gauge },
  { key: "dependencies", icon: GitMerge },
] as const;

/**
 * "المهمة الأعلى أثرًا الآن" — the highest-scoring open task that isn't waiting on another one,
 * with the reasons from `scoreTask()`.
 */
type TopTaskHeroProps = { task?: ScoredTask; projectName?: string; today: string };

export async function TopTaskHero({ task, projectName, today }: TopTaskHeroProps) {
  const t = await getT();
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-xl bg-gradient-to-bl from-brand-600 via-brand-700 to-brand-900 dark:via-brand-600 dark:to-violet-600 p-6 text-on-brand shadow-card sm:p-7"
    >
      {/* Decorative rings */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 size-72 rounded-full border border-on-brand/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-10 -end-2 size-44 rounded-full border border-on-brand/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 start-1/3 size-56 rounded-full bg-violet-500/30 blur-3xl" />

      <div className="relative">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-on-brand/10 px-2.5 py-1 text-xs font-medium text-on-brand/85 ring-1 ring-on-brand/15">
          <Zap className="size-3.5" aria-hidden="true" />
          {t("hero.badge")}
        </p>
        <h2 id="hero-heading" className="mt-4 text-xl font-semibold tracking-tight sm:text-2xl">
          {t("hero.title")}
        </h2>
        {task ? (
          <div className="mt-4 rounded-xl bg-on-brand/10 p-4 ring-1 ring-on-brand/15 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-semibold leading-7">{task.title}</p>
              <span className="rounded-md bg-on-brand ring-1 ring-on-brand/20">
                <PriorityBadge level={task.priority.level} score={task.priority.score} />
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-brand/85">
              {projectName && (
                <span className="inline-flex items-center gap-1">
                  <FolderKanban className="size-3.5" aria-hidden="true" />
                  {projectName}
                </span>
              )}
              {task.due_date && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  {t.cap(relativeDueLabel(task.due_date, today))}
                </span>
              )}
              {task.assignee_name && (
                <span className="inline-flex items-center gap-1">
                  <User className="size-3.5" aria-hidden="true" />
                  {task.assignee_name}
                </span>
              )}
            </div>
            {task.priority.reasons.length > 0 && (
              <div className="mt-3 border-t border-on-brand/15 pt-3">
                <p className="text-xs font-medium text-on-brand/70">{t("hero.why")}</p>
                <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                  {task.priority.reasons.map((r) => (
                    <li key={r.key} className="inline-flex items-center gap-1 text-xs text-on-brand">
                      <Check className="size-3.5 text-on-brand/70" aria-hidden="true" />
                      {t(r)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ExplainPanel
              key={task.id}
              taskId={task.id}
              savedReason={task.ai_reason}
              savedScore={task.priority_score === null ? null : Math.round(Number(task.priority_score))}
              currentScore={task.priority.score}
            />
            <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-on-brand/70">
              <span>
                {t("hero.score")} <span className="tabular font-semibold text-on-brand">{task.priority.score}</span>/100
              </span>
              <Link
                href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-on-brand hover:underline"
              >
                {t("common.details")}
                <ArrowLeft className="ltr:-scale-x-100 size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-2 max-w-lg text-sm leading-6 text-on-brand/85">
            {t("hero.empty")}
          </p>
        )}

        <div className="mt-6">
          <p className="text-xs text-on-brand/70">{t("hero.factorsTitle")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {FACTORS.map(({ key, icon: Icon }) => (
              <li
                key={key}
                className="inline-flex items-center gap-1.5 rounded-lg bg-on-brand/10 px-2.5 py-1.5 text-xs font-medium ring-1 ring-on-brand/15 backdrop-blur-sm"
              >
                <Icon className="size-3.5 text-on-brand/70" aria-hidden="true" />
                {t(`hero.factors.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
