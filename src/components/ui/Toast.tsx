"use client";

import { useT } from "@/i18n/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, CircleCheck, CircleX, X } from "lucide-react";

type ToastTone = "success" | "error" | "reminder";
type ToastAction = { label: string; href: string };
type ToastItem = { id: number; message: string; tone: ToastTone; action?: ToastAction };

const EVENT = "pp:toast";
const DURATION_MS = 3500;
let nextId = 1;

/** Shows a short confirmation, e.g. `toast(t("toasts.taskSaved"))`. Client-side only. */
export function toast(message: string, tone: ToastTone = "success", action?: ToastAction) {
  window.dispatchEvent(new CustomEvent<ToastItem>(EVENT, { detail: { id: nextId++, message, tone, action } }));
}

/** A reminder stays longer: it is news, not a confirmation. */
const durationOf = (tone: ToastTone) => (tone === "reminder" ? 12_000 : DURATION_MS);
const ICONS = { success: CircleCheck, error: CircleX, reminder: BellRing } as const;
const ICON_TONE = { success: "text-success-700", error: "text-danger-700", reminder: "text-brand-700" } as const;

/** Mounted once in the root layout. Polite live region, bottom of the screen. */
export function Toaster() {
  const tr = useT();
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const item = (e as CustomEvent<ToastItem>).detail;
      setItems((list) => [...list.slice(-2), item]);
      window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== item.id)), durationOf(item.tone));
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-60 flex flex-col items-center gap-2 px-4"
    >
      {items.map((t) => {
        const Icon = ICONS[t.tone];
        return (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-center gap-2.5 rounded-xl border border-line bg-surface py-2.5 ps-3.5 pe-2 text-sm text-ink shadow-popover"
          >
            <Icon className={`size-4.5 shrink-0 ${ICON_TONE[t.tone]}`} aria-hidden="true" />
            <p className="min-w-0 flex-1 auto-dir" dir="auto">
              {t.message}
            </p>
            {t.action && (
              <Link
                href={t.action.href}
                onClick={() => setItems((list) => list.filter((x) => x.id !== t.id))}
                className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50"
              >
                {t.action.label}
              </Link>
            )}
            <button
              type="button"
              aria-label={tr("common.closeNotice")}
              onClick={() => setItems((list) => list.filter((x) => x.id !== t.id))}
              className="grid size-7 shrink-0 place-items-center rounded-md text-ink-subtle transition-colors outline-none hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-200"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
