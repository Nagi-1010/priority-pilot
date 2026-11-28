import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarCheck, CircleCheck, Clock } from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { TodaySkeleton } from "@/components/shell/PageSkeletons";
import { TodayPlanList, WaitingList } from "@/components/today/TodayPlanList";
import { Alert } from "@/components/ui/Alert";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatLongDate } from "@/lib/dashboard/dates";
import { getDashboardData } from "@/lib/dashboard/queries";
import { planToday } from "@/lib/dashboard/today";
import { hoursLabel } from "@/lib/priority/conflicts";
import { byPriority, withPriority } from "@/lib/priority/score";

export const metadata: Metadata = { title: "مهام اليوم" };

export default function TodayPage() {
  return (
    <div className="animate-fade-in space-y-6">
      <Suspense fallback={<TodaySkeleton />}>
        <TodayContent />
      </Suspense>
    </div>
  );
}

async function TodayContent() {
  const { today, tasks, projects, dependencies, loadError } = await getDashboardData();
  const open = withPriority(tasks, dependencies, today)
    .filter((t) => t.status !== "done")
    .sort(byPriority);
  const plan = planToday(open, tasks, dependencies, today);
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const over = plan.hours > plan.capacity;

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">مهام اليوم</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {formatLongDate(today)} · خطة يومك بقواعد واضحة: المتأخرة أولًا، ثم مستحقة اليوم، ثم الأعلى درجة حتى تمتلئ
          ساعات اليوم.
        </p>
      </header>

      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <KpiCard
          label="في خطة اليوم"
          value={plan.items.length}
          hint={`من ${open.length} مهمة مفتوحة`}
          icon={CalendarCheck}
          tone="brand"
        />
        <KpiCard
          label="الجهد التقديري"
          value={hoursLabel(plan.hours)}
          hint={over ? `أكثر من طاقة اليوم (${hoursLabel(plan.capacity)}): فوّض أو أعد الجدولة` : `من طاقة اليوم (${hoursLabel(plan.capacity)})`}
          icon={Clock}
          tone={over ? "danger" : "brand"}
          alert={over}
          footer={
            <ProgressBar
              value={(plan.hours / plan.capacity) * 100}
              tone={over ? "danger" : "brand"}
              label="الجهد التقديري من طاقة اليوم"
            />
          }
        />
        <KpiCard
          label="أنجزت اليوم"
          value={plan.doneToday}
          hint="مهام تغيّرت حالتها إلى «منجزة» اليوم"
          icon={CircleCheck}
          tone="success"
        />
      </div>

      <TodayPlanList items={plan.items} today={today} projectNames={projectNames} />
      <WaitingList items={plan.waiting} today={today} />
    </>
  );
}
