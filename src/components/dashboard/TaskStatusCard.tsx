import Link from "next/link";
import { ArrowLeft, CalendarCheck, CircleCheck, Clock, Flame, type LucideIcon } from "lucide-react";
import { cardClasses } from "@/components/ui/Card";
import { getT } from "@/i18n/server";
import type { TaskStatusTab } from "@/lib/dashboard/status";

const ITEMS: { tab: TaskStatusTab; icon: LucideIcon; tone: string; alert: string }[] = [
  { tab: "overdue", icon: Clock, tone: "bg-danger-50 text-danger-700", alert: "text-danger-700" },
  { tab: "today", icon: CalendarCheck, tone: "bg-brand-50 text-brand-700", alert: "text-ink" },
  { tab: "critical", icon: Flame, tone: "bg-critical-50 text-critical-700", alert: "text-critical-700" },
  { tab: "done", icon: CircleCheck, tone: "bg-success-50 text-success-700", alert: "text-ink" },
];

/** «حالة المهام»: one count per status. The whole card opens /dashboard/status. */
export async function TaskStatusCard({ counts }: { counts: Record<TaskStatusTab, number> }) {
  const t = await getT();
  return (
    <Link
      href="/dashboard/status"
      aria-label={t("status.cardLabel", {
        overdue: counts.overdue,
        today: counts.today,
        critical: counts.critical,
        done: counts.done,
      })}
      className={`${cardClasses(true)} block p-5 outline-none focus-visible:ring-2 focus-visible:ring-brand-200 sm:p-6`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink">{t("status.title")}</h2>
        <ArrowLeft
          className="lift-icon size-4 text-ink-subtle transition-colors group-hover:text-brand-700 ltr:-scale-x-100"
          aria-hidden="true"
        />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line sm:rtl:divide-x-reverse">
        {ITEMS.map(({ tab, icon: Icon, tone, alert }) => (
          <div key={tab} className="flex items-center gap-3 sm:px-4 sm:first:ps-0">
            <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone}`}>
              <Icon className="lift-icon size-4.5" aria-hidden="true" />
            </span>
            {/* dt before dd in the markup; the number shows on top. */}
            <div className="flex min-w-0 flex-col-reverse">
              <dt className="mt-1 truncate text-xs text-ink-muted">{t(`status.tabs.${tab}`)}</dt>
              <dd className={`tabular text-2xl leading-none font-semibold ${counts[tab] > 0 ? alert : "text-ink"}`}>
                {counts[tab]}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </Link>
  );
}
