"use client";

import { useRef, useState, useTransition } from "react";
import { Info, Sparkles } from "lucide-react";
import { explainTaskAction } from "@/app/dashboard/ai-actions";
import { Spinner } from "@/components/ui/Spinner";

type ExplainPanelProps = {
  taskId: string;
  /** Saved `ai_reason` — shown right away, no API call. */
  savedReason: string | null;
  savedScore: number | null;
  currentScore: number;
};

/**
 * «اشرح بالذكاء الاصطناعي» inside the (dark) top-task hero. Claude is called only on click;
 * failures keep the rule-based reasons above it and show a gentle note.
 */
export function ExplainPanel({ taskId, savedReason, savedScore, currentScore }: ExplainPanelProps) {
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const [notice, setNotice] = useState<string>();
  const [fresh, setFresh] = useState<string>();

  const reason = fresh ?? savedReason;
  const stale = !fresh && savedReason !== null && savedScore !== null && savedScore !== currentScore;

  function explain() {
    if (busy.current) return; // guard against double clicks before `pending` re-renders
    busy.current = true;
    setNotice(undefined);
    startTransition(async () => {
      try {
        const res = await explainTaskAction(taskId);
        if (res.ok) setFresh(res.reason);
        else setNotice(res.message);
      } catch {
        setNotice("تعذّر الوصول إلى Claude الآن. الأسباب المحسوبة أعلاه ما زالت صالحة.");
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <div className="mt-3 border-t border-white/15 pt-3">
      {reason && (
        <div className="mb-3 rounded-lg bg-white/10 p-3 ring-1 ring-white/15">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-100">
            <Sparkles className="size-3.5" aria-hidden="true" />
            شرح Claude
            {stale && <span className="text-brand-200">· الدرجة تغيّرت منذ هذا الشرح</span>}
          </p>
          <p className="mt-1.5 text-sm leading-6 text-white">{reason}</p>
        </div>
      )}

      {notice && (
        <p role="status" className="mb-3 flex items-start gap-1.5 text-xs leading-5 text-brand-100">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      )}

      <button
        type="button"
        onClick={explain}
        disabled={pending}
        aria-busy={pending}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-brand-700 shadow-sm transition-colors outline-none hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-80"
      >
        {pending ? <Spinner className="size-3.5" /> : <Sparkles className="size-3.5" aria-hidden="true" />}
        {pending ? "Claude يحلّل…" : reason ? "حدّث الشرح بالذكاء الاصطناعي" : "اشرح بالذكاء الاصطناعي"}
      </button>
    </div>
  );
}
