import { CalendarClock, GitMerge, Gauge, Target, Zap } from "lucide-react";

const FACTORS = [
  { label: "الأثر", icon: Target },
  { label: "الإلحاح", icon: CalendarClock },
  { label: "الجهد", icon: Gauge },
  { label: "التبعيات", icon: GitMerge },
];

/**
 * "المهمة الأعلى أثرًا الآن" — the single task to start with.
 * Empty state for now: the priority score that picks it is computed in Step 3.
 */
export function TopTaskHero({ hasTasks }: { hasTasks: boolean }) {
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
        <p className="mt-2 max-w-lg text-sm leading-6 text-brand-100">
          {hasTasks
            ? "يجري تجهيز محرّك الأولويات: قريبًا ستظهر هنا المهمة التي تستحق انتباهك أولًا مع درجة أولويتها."
            : "أضف مهام مشروعك، وسيختار لك موجّه الأولويات هنا المهمة التي تستحق أن تبدأ بها."}
        </p>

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
