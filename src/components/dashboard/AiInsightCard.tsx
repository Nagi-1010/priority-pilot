import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { getT } from "@/i18n/server";

type AiInsightCardProps = {
  /** Whether the server has a Claude key (only the boolean reaches the page, never the key). */
  enabled: boolean;
  conflictsCount: number;
  highConflicts: number;
};

/** «رؤية الذكاء الاصطناعي»: the whole card opens /dashboard/ai. Claude is only called from that page's buttons. */
export async function AiInsightCard({ enabled, conflictsCount, highConflicts }: AiInsightCardProps) {
  const t = await getT();
  return (
    <Link
      href="/dashboard/ai"
      className="group lift block h-full rounded-xl bg-gradient-to-br from-brand-300 via-violet-500 to-brand-500 p-px shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(0.75rem-1px)] bg-surface p-5 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -start-16 size-40 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-on-brand shadow-brand">
            <Sparkles className="lift-icon size-4.5" aria-hidden="true" />
          </span>
          <Badge tone={enabled ? "success" : "neutral"} dot>
            {enabled ? t("ai.enabled") : t("ai.disabled")}
          </Badge>
        </div>

        <h2 className="relative mt-4 text-[15px] font-semibold text-ink">{t("ai.insightTitle")}</h2>

        <div className="relative mt-auto flex items-end justify-between gap-3 pt-6">
          <p>
            <span className="tabular block text-3xl leading-none font-semibold text-ink">{conflictsCount}</span>
            <span className="mt-1.5 block text-xs text-ink-muted">
              {t("ai.conflictsFound")}
              {highConflicts > 0 && <span className="text-danger-700"> · {t("ai.insightHigh", { count: highConflicts })}</span>}
            </span>
          </p>
          <ArrowLeft
            className="lift-icon size-4 text-ink-subtle transition-colors group-hover:text-brand-700 ltr:-scale-x-100"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
