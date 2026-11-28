import { ArrowLeft, GitPullRequestArrow, Sparkles, Zap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

type AiInsightCardProps = {
  /** Whether the server has a Claude key (only the boolean reaches the page, never the key). */
  enabled: boolean;
  conflictsCount: number;
  highConflicts: number;
};

/** What Claude does in the app, and where to trigger it. Calls happen only on the buttons. */
export function AiInsightCard({ enabled, conflictsCount, highConflicts }: AiInsightCardProps) {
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
              رؤية الذكاء الاصطناعي
            </h2>
          </div>
          <Badge tone={enabled ? "success" : "neutral"} dot>
            {enabled ? "مفعّل" : "غير مفعّل"}
          </Badge>
        </div>

        <p className="relative mt-4 text-sm leading-6 text-ink-muted">
          يشرح Claude <span className="font-medium text-ink">لماذا تبدأ بمهمة دون أخرى</span>، ويرتّب التعارضات مع
          اقتراح عملي لكل منها. لا يُستدعى إلا حين تضغط الزر.
        </p>

        <ul className="relative mt-4 space-y-2 text-sm">
          <li className="flex items-center gap-2 text-ink-muted">
            <Zap className="size-4 text-brand-500" aria-hidden="true" />
            «اشرح بالذكاء الاصطناعي» في بطاقة المهمة الأعلى أثرًا
          </li>
          <li>
            <a href="#conflicts" className="flex items-center gap-2 text-ink-muted hover:text-ink">
              <GitPullRequestArrow className="size-4 text-violet-700" aria-hidden="true" />
              <span>
                تعارضات مكتشفة: <span className="tabular font-semibold text-ink">{conflictsCount}</span>
                {highConflicts > 0 && <span className="text-danger-700"> ({highConflicts} عالية)</span>}
              </span>
              <ArrowLeft className="ms-auto size-3.5" aria-hidden="true" />
            </a>
          </li>
        </ul>

        {!enabled && (
          <p className="relative mt-auto pt-4 text-xs leading-5 text-ink-subtle">
            أضف ANTHROPIC_API_KEY في إعدادات الخادم لتفعيله. حتى ذلك الحين تعرض اللوحة التحليل المحسوب تلقائيًا.
          </p>
        )}
      </div>
    </section>
  );
}
