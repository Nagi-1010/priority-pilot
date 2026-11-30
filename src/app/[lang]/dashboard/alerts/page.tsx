import { getT, pageTitle } from "@/i18n/server";
import { Suspense } from "react";
import { AlertsBoard } from "@/components/alerts/AlertsBoard";
import { AlertsSkeleton } from "@/components/shell/PageSkeletons";
import { Alert } from "@/components/ui/Alert";
import { attentionCount } from "@/lib/alerts/alerts";
import { getAlerts } from "@/lib/alerts/queries";

export const generateMetadata = pageTitle("nav.alerts");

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
  const t = await getT();
  const { visible, reviewedCount, loadError, dismissError } = await getAlerts();
  const attention = attentionCount(visible);

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t("nav.alerts")}</h1>
        {visible.length > 0 && (
          <p className="mt-1 text-sm text-ink-muted">
            {t("alerts.pending", { count: visible.length })}
            {attention > 0 && attention < visible.length && ` · ${t("alerts.needAttention", { count: attention })}`}
          </p>
        )}
      </header>

      {loadError && <Alert tone="error">{t("errors.loadFailed")}</Alert>}
      {dismissError && !loadError && (
        <Alert tone="error">{t("alerts.dismissLoadFailed")}</Alert>
      )}

      <AlertsBoard alerts={visible} reviewedCount={reviewedCount} />
    </>
  );
}

