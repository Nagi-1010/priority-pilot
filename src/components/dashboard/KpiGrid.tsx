import { CalendarCheck, CircleCheck, Clock, Flame } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { DashboardMetrics } from "@/lib/dashboard/metrics";
import { KpiCard } from "./KpiCard";

export function KpiGrid({ metrics: m }: { metrics: DashboardMetrics }) {
  const weekValue = m.week.percent === null ? "—" : `${m.week.percent}%`;
  const weekHint = m.week.total
    ? `${m.week.done} من ${m.week.total} مستحقة هذا الأسبوع`
    : "لا مهام مستحقة هذا الأسبوع";

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <KpiCard
        label="مهام اليوم"
        value={m.dueTodayCount}
        hint={m.dueTodayCount ? "مستحقة قبل نهاية اليوم" : "لا مهام مستحقة اليوم"}
        icon={CalendarCheck}
        tone="brand"
      />
      <KpiCard
        label="متأخرة"
        value={m.overdueCount}
        hint={m.overdueCount ? "تجاوزت موعدها النهائي" : "لا تأخير — أحسنت"}
        icon={Clock}
        tone="danger"
        alert={m.overdueCount > 0}
      />
      <KpiCard
        label="حرجة"
        value={m.criticalCount}
        hint="مهام مفتوحة بدرجة أولوية 70 فأكثر"
        icon={Flame}
        tone="critical"
        alert={m.criticalCount > 0}
      />
      <KpiCard
        label="نسبة الإنجاز هذا الأسبوع"
        value={weekValue}
        hint={weekHint}
        icon={CircleCheck}
        tone="success"
        footer={<ProgressBar value={m.week.percent ?? 0} tone="success" label="نسبة الإنجاز هذا الأسبوع" />}
      />
    </div>
  );
}
