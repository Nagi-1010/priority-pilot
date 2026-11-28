import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertsBoard } from "@/components/alerts/AlertsBoard";
import { AlertsSkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { alertsCountLabel, attentionCount } from "@/lib/alerts/alerts";
import { getAlerts } from "@/lib/alerts/queries";

export const metadata: Metadata = { title: "التنبيهات" };

export default function AlertsPage() {
  return (
    <div className="animate-fade-in space-y-8">
      <Suspense fallback={<AlertsSkeleton />}>
        <AlertsContent />
      </Suspense>
    </div>
  );
}

async function AlertsContent() {
  const { visible, reviewedCount, loadError, dismissError } = await getAlerts();

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">التنبيهات</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {visible.length > 0 ? pendingLabel(visible.length, attentionCount(visible)) : "كل شيء تحت السيطرة"}
          {" — "}مهام متأخرة، ومستحقة اليوم أو خلال 48 ساعة، ومحجوبة، وتعارضات عالية الخطورة.
        </p>
      </header>

      {loadError && <Alert tone="error">تعذّر تحميل بعض البيانات. حدّث الصفحة أو حاول لاحقًا.</Alert>}
      {dismissError && !loadError && (
        <Alert tone="error">تعذّر تحميل التنبيهات المراجَعة، لذا تظهر كل التنبيهات الآن.</Alert>
      )}

      <AlertsBoard alerts={visible} reviewedCount={reviewedCount} />
    </>
  );
}

/** "14 تنبيهًا بانتظار المراجعة، منها 9 تحتاج انتباهك" — the 9 matches the bell (high + medium). */
function pendingLabel(total: number, attention: number): string {
  const base = `${alertsCountLabel(total)} بانتظار المراجعة`;
  if (attention === 0 || attention === total) return base;
  return `${base}، منها ${attention} ${attention === 1 ? "يحتاج" : "تحتاج"} انتباهك (يعدّها الجرس)`;
}
