"use client";

import { useRef, useState, useTransition } from "react";
import { GitPullRequestArrow, Info, Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import { analyzeConflictsAction } from "@/app/dashboard/ai-actions";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import type { AiConflict } from "@/lib/ai/conflicts";
import type { Severity } from "@/lib/priority/conflicts";

const SEVERITY: Record<Severity, { label: string; tone: BadgeTone; box: string }> = {
  high: { label: "عالية", tone: "danger", box: "border-danger-200/70 bg-danger-50/50" },
  medium: { label: "متوسطة", tone: "warning", box: "border-warning-200/70 bg-warning-50/50" },
  low: { label: "منخفضة", tone: "neutral", box: "border-line bg-canvas" },
};

type ConflictsPanelProps = {
  /** Rule-based conflicts from `detectConflicts()` (computed on the server on every request). */
  conflicts: AiConflict[];
};

/** «تعارضات تحتاج انتباهك»: rule-based by default; Claude rewrites and ranks them on click. */
export function ConflictsPanel({ conflicts }: ConflictsPanelProps) {
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const [aiList, setAiList] = useState<AiConflict[]>();
  const [notice, setNotice] = useState<string>();

  const list = aiList ?? conflicts;
  const highCount = list.filter((c) => c.severity === "high").length;

  function analyze() {
    if (busy.current) return;
    busy.current = true;
    setNotice(undefined);
    startTransition(async () => {
      try {
        const res = await analyzeConflictsAction();
        if (res.ok) setAiList(res.conflicts);
        else setNotice(res.message);
      } catch {
        setNotice("تعذّر الوصول إلى Claude الآن. إليك التحليل المحسوب تلقائيًا.");
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <Card id="conflicts" aria-labelledby="conflicts-heading" className="scroll-mt-24">
      <CardHeader
        id="conflicts-heading"
        icon={GitPullRequestArrow}
        title="تعارضات تحتاج انتباهك"
        description="تبعيات متضاربة، أيام مزدحمة، ومهام مهمة بلا موعد — تُكتشف تلقائيًا من بياناتك."
        action={
          list.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={analyze} disabled={pending} aria-busy={pending}>
              {pending ? <Spinner /> : <Sparkles className="size-4 text-violet-600" aria-hidden="true" />}
              {pending ? "Claude يحلّل…" : "حلّل بالذكاء الاصطناعي"}
            </Button>
          ) : undefined
        }
      />
      <div className="space-y-3 px-5 pb-5">
        {notice && (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-brand-50/60 px-3 py-2 text-xs leading-5 text-brand-800">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}
        {aiList && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600">
            <Sparkles className="size-3.5" aria-hidden="true" />
            رتّبها Claude وصاغ اقتراحاتها
          </p>
        )}

        {list.length === 0 ? (
          <EmptyState
            compact
            icon={ShieldCheck}
            title="لا تعارضات الآن"
            description="مواعيدك وتبعياتك متّسقة. سننبّهك هنا فور ظهور أي تعارض."
          />
        ) : (
          <>
            <p className="text-xs text-ink-subtle">
              <span className="tabular font-semibold text-ink">{list.length}</span> تعارضات
              {highCount > 0 && (
                <>
                  ، منها <span className="tabular font-semibold text-danger-700">{highCount}</span> عالية الخطورة
                </>
              )}
            </p>
            <ul className="grid gap-2.5 md:grid-cols-2">
              {list.map((c) => {
                const s = SEVERITY[c.severity];
                return (
                  <li key={`${c.type}:${c.task_ids.join(",")}`} className={`rounded-xl border px-3.5 py-3 ${s.box}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm leading-6 text-ink">{c.message_ar}</p>
                      <Badge tone={s.tone}>{s.label}</Badge>
                    </div>
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-ink-muted">
                      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-warning-600" aria-hidden="true" />
                      {c.suggestion_ar}
                    </p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}
