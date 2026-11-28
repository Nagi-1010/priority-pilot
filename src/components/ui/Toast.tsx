"use client";

import { useT } from "@/i18n/client";
import { useEffect, useState } from "react";
import { CircleCheck, CircleX, X } from "lucide-react";

type ToastTone = "success" | "error";
type ToastItem = { id: number; message: string; tone: ToastTone };

const EVENT = "pp:toast";
const DURATION_MS = 3500;
let nextId = 1;

/** Shows a short confirmation, e.g. `toast(t("toasts.taskSaved"))`. Client-side only. */
export function toast(message: string, tone: ToastTone = "success") {
  window.dispatchEvent(new CustomEvent<ToastItem>(EVENT, { detail: { id: nextId++, message, tone } }));
}

/** Mounted once in the root layout. Polite live region, bottom of the screen. */
export function Toaster() {
  const tr = useT();
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const item = (e as CustomEvent<ToastItem>).detail;
      setItems((list) => [...list.slice(-2), item]);
      window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== item.id)), DURATION_MS);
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
        const Icon = t.tone === "success" ? CircleCheck : CircleX;
        return (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-center gap-2.5 rounded-xl border border-line bg-surface py-2.5 ps-3.5 pe-2 text-sm text-ink shadow-popover"
          >
            <Icon
              className={`size-4.5 shrink-0 ${t.tone === "success" ? "text-success-700" : "text-danger-700"}`}
              aria-hidden="true"
            />
            <p className="min-w-0 flex-1">{t.message}</p>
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
