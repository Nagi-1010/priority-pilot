"use client";

import { useT } from "@/i18n/client";
import { useRef, useState, useTransition } from "react";
import { Info, Sparkles } from "lucide-react";
import { explainTaskAction } from "@/app/[lang]/dashboard/ai-actions";
import { Spinner } from "@/components/ui/Spinner";

type ExplainPanelProps = {
  taskId: string;
  /** Saved `ai_reason` — shown right away, no API call. */
  savedReason: string | null;
  savedScore: number | null;
  currentScore: number;
  /** "dark" = on the brand hero, "light" = in a normal card/list row. */
  tone?: "dark" | "light";
};

/**
 * «اشرح بالذكاء الاصطناعي» inside the (dark) top-task hero. Claude is called only on click;
 * failures keep the rule-based reasons above it and show a gentle note.
 */
const STYLES = {
  dark: {
    wrap: "",
    box: "mb-3 rounded-lg bg-on-brand/10 p-3 ring-1 ring-on-brand/15",
    label: "text-on-brand/85",
    stale: "text-on-brand/70",
    text: "text-on-brand",
    notice: "text-on-brand/85",
    button:
      "h-8 bg-on-brand text-brand-700 shadow-sm hover:bg-on-brand/90 focus-visible:ring-2 focus-visible:ring-on-brand/60 dark:text-brand-600",
  },
  light: {
    wrap: "",
    box: "mb-2 rounded-lg bg-violet-500/5 p-3 ring-1 ring-violet-500/15",
    label: "text-violet-700",
    stale: "text-ink-subtle",
    text: "text-ink",
    notice: "text-ink-muted",
    button:
      "h-8 border border-line bg-surface text-ink shadow-sm hover:border-line-strong hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-brand-200",
  },
};

export function ExplainPanel({ taskId, savedReason, savedScore, currentScore, tone = "dark" }: ExplainPanelProps) {
  const s = STYLES[tone];
  const t = useT();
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
        setNotice(t("ai.explainFailed"));
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <div className={s.wrap}>
      {reason && (
        <div className={s.box}>
          <p className={`inline-flex flex-wrap items-center gap-1.5 text-xs font-medium ${s.label}`}>
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t("ai.explanation")}
            {stale && <span className={s.stale}>· {t("ai.stale")}</span>}
          </p>
          <p dir="auto" className={`auto-dir mt-1.5 text-sm leading-6 ${s.text}`}>{reason}</p>
        </div>
      )}

      {notice && (
        <p role="status" className={`mb-2 flex items-start gap-1.5 text-xs leading-5 ${s.notice}`}>
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      )}

      <button
        type="button"
        onClick={explain}
        disabled={pending}
        aria-busy={pending}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-80 ${s.button}`}
      >
        {pending ? (
          <Spinner className="size-3.5" />
        ) : (
          <Sparkles className={`size-3.5 ${tone === "light" ? "text-violet-700" : ""}`} aria-hidden="true" />
        )}
        {pending ? t("ai.analyzing") : reason ? t("ai.refresh") : t("ai.explain")}
      </button>
    </div>
  );
}
