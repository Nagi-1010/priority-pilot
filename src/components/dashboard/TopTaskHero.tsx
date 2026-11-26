import Link from "next/link";
import { ArrowLeft, CalendarClock, FolderKanban, GitMerge, Gauge, Target, User, Zap } from "lucide-react";
import { PriorityBadge } from "@/components/ui/PriorityBadge";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { DashboardTask } from "@/lib/dashboard/types";

const FACTORS = [
  { label: "الأثر", icon: Target },
  { label: "الإلحاح", icon: CalendarClock },
  { label: "الجهد", icon: Gauge },
  { label: "التبعيات", icon: GitMerge },
];

/**
 * "المهمة الأعلى أثرًا الآن" — the single task to start with.
 * Until the priority score lands (Step 3) it shows the first open task by due date, then impact.
 */
type TopTaskHeroProps = { task?: DashboardTask; projectName?: string; today: string };

export function TopTaskHero({ task, projectName, today }: TopTaskHeroProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-brand-600 via-brand-700 to-brand-900 p-6 text-white shadow-card sm:p-7"
    >
      {/* Decorative rings */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 size-72 rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-10 -end-2 size-44 rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 start-1/3 size-56 rounded-full bg-violet-500/30 blur-3xl" />

      <div className="relative">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/15">
          <Zap className="size-3.5" aria-hidden="true" />
          ركّز هنا أولًا
        </p>
        <h2 id="hero-heading" className="mt-4 text-xl font-semibold tracking-tight sm:text-2xl">
          المهمة الأعلى أثرًا الآن
        </h2>
        {task ? (
          <div className="mt-4 rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-semibold leading-7">{task.title}</p>
              <span className="rounded-md bg-white ring-1 ring-white/20">
                <PriorityBadge impact={task.impact} />
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-100">
              {projectName && (
                <span className="inline-flex items-center gap-1">
                  <FolderKanban className="size-3.5" aria-hidden="true" />
                  {projectName}
                </span>
              )}
              {task.due_date && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  {relativeDueLabel(task.due_date, today)}
                </span>
              )}
              {task.assignee_name && (
                <span className="inline-flex items-center gap-1">
                  <User className="size-3.5" aria-hidden="true" />
                  {task.assignee_name}
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-brand-200">
              <span>مؤقتًا حسب الموعد والأثر — محرّك الأولويات قادم قريبًا.</span>
              <Link
                href={`/dashboard/tasks?q=${encodeURIComponent(task.title)}`}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-white hover:underline"
              >
                التفاصيل
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-2 max-w-lg text-sm leading-6 text-brand-100">
            أضف مهام مشروعك، وسيختار لك موجّه الأولويات هنا المهمة التي تستحق أن تبدأ بها.
          </p>
        )}

        <div className="mt-6">
          <p className="text-xs text-brand-200">تُحسب الأولوية من:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {FACTORS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium ring-1 ring-white/15 backdrop-blur-sm"
              >
                <Icon className="size-3.5 text-brand-200" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
