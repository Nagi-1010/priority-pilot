import { getT } from "@/i18n/server";
import { CalendarCheck, CircleCheck, Clock, Flame } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { DashboardMetrics } from "@/lib/dashboard/metrics";
import { KpiCard } from "./KpiCard";

export async function KpiGrid({ metrics: m }: { metrics: DashboardMetrics }) {
  const t = await getT();
  const weekValue = m.week.percent === null ? "—" : `${m.week.percent}%`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <KpiCard
        label={t("dashboard.kpi.today")}
        value={m.dueTodayCount}
        icon={CalendarCheck}
        tone="brand"
      />
      <KpiCard
        label={t("dashboard.kpi.overdue")}
        value={m.overdueCount}
        icon={Clock}
        tone="danger"
        alert={m.overdueCount > 0}
      />
      <KpiCard
        label={t("dashboard.kpi.critical")}
        value={m.criticalCount}
        icon={Flame}
        tone="critical"
        alert={m.criticalCount > 0}
      />
      <KpiCard
        label={t("dashboard.kpi.week")}
        value={weekValue}
        icon={CircleCheck}
        tone="success"
        footer={<ProgressBar value={m.week.percent ?? 0} tone="success" label={t("dashboard.kpi.week")} />}
      />
    </div>
  );
}
