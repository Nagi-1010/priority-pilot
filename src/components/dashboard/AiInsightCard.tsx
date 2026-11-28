import { getT } from "@/i18n/server";
import { ArrowLeft, GitPullRequestArrow, Sparkles, Zap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

type AiInsightCardProps = {
  /** Whether the server has a Claude key (only the boolean reaches the page, never the key). */
  enabled: boolean;
  conflictsCount: number;
  highConflicts: number;
};

/** What Claude does in the app, and where to trigger it. Calls happen only on the buttons. */
export async function AiInsightCard({ enabled, conflictsCount, highConflicts }: AiInsightCardProps) {
  const t = await getT();
  return (
    <section
      aria-labelledby="ai-heading"
      className="rounded-xl bg-gradient-to-br from-brand-300 via-violet-500 to-brand-500 p-px shadow-card"
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(0.75rem-1px)] bg-surface p-5">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -start-16 size-40 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-on-brand shadow-brand">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <h2 id="ai-heading" className="text-sm font-semibold text-ink">
              {t("ai.insightTitle")}
            </h2>
          </div>
          <Badge tone={enabled ? "success" : "neutral"} dot>
            {enabled ? t("ai.enabled") : t("ai.disabled")}
          </Badge>
        </div>

        <p className="relative mt-4 text-sm leading-6 text-ink-muted">
          {t("ai.insightText")}
        </p>

        <ul className="relative mt-4 space-y-2 text-sm">
          <li className="flex items-center gap-2 text-ink-muted">
            <Zap className="size-4 text-brand-500" aria-hidden="true" />
            {t("ai.insightExplainHint")}
          </li>
          <li>
            <a href="#conflicts" className="flex items-center gap-2 text-ink-muted hover:text-ink">
              <GitPullRequestArrow className="size-4 text-violet-700" aria-hidden="true" />
              <span>
                {t("ai.insightConflicts")} <span className="tabular font-semibold text-ink">{conflictsCount}</span>
                {highConflicts > 0 && <span className="text-danger-700"> ({t("ai.insightHigh", { count: highConflicts })})</span>}
              </span>
              <ArrowLeft className="ltr:-scale-x-100 ms-auto size-3.5" aria-hidden="true" />
            </a>
          </li>
        </ul>

        {!enabled && (
          <p className="relative mt-auto pt-4 text-xs leading-5 text-ink-subtle">
            {t("ai.insightNoKey")}
          </p>
        )}
      </div>
    </section>
  );
}
