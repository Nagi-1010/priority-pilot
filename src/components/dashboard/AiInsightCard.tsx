import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

/** Placeholder for Claude's "why this task first" insight (Step 4). */
export function AiInsightCard() {
  return (
    <section
      aria-labelledby="ai-heading"
      className="rounded-2xl bg-gradient-to-br from-brand-300 via-violet-500 to-brand-500 p-px shadow-card"
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(1rem-1px)] bg-surface p-5">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -start-16 size-40 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-brand">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <h2 id="ai-heading" className="text-sm font-semibold text-ink">
              رؤية الذكاء الاصطناعي
            </h2>
          </div>
          <Badge tone="brand">قريبًا</Badge>
        </div>

        <p className="relative mt-4 text-sm leading-6 text-ink-muted">
          سيحلّل Claude مهامك ويشرح لك بلغة واضحة <span className="font-medium text-ink">لماذا تبدأ بمهمة دون أخرى</span>،
          وينبّهك إلى التعارضات قبل أن تؤخّر التسليم.
        </p>

        <div className="relative mt-5 space-y-2" aria-hidden="true">
          <div className="h-2 w-11/12 rounded-full bg-gradient-to-l from-brand-100 to-transparent" />
          <div className="h-2 w-3/4 rounded-full bg-gradient-to-l from-brand-100 to-transparent" />
          <div className="h-2 w-1/2 rounded-full bg-gradient-to-l from-brand-100 to-transparent" />
        </div>
      </div>
    </section>
  );
}
