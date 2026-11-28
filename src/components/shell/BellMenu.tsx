"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, ShieldCheck } from "lucide-react";
import { ALERT_ICONS, SEVERITY_STYLE } from "@/components/alerts/alertStyle";
import { iconButtonClasses } from "@/components/ui/IconButton";
import { alertsCountLabel, type TaskAlert } from "@/lib/alerts/alerts";

type BellMenuProps = {
  /** Not-reviewed high + medium alerts (the badge). */
  count: number;
  /** The top alerts, most severe first. */
  alerts: TaskAlert[];
  /** All not-reviewed alerts, low included. */
  total: number;
};

export function BellMenu({ count, alerts, total }: BellMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close on navigation (render-time reset instead of an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = count > 0 ? `التنبيهات — ${alertsCountLabel(count)} تحتاج المراجعة` : "التنبيهات";

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        title={label}
        aria-haspopup="true"
        aria-expanded={open}
        className={`${iconButtonClasses} ${open ? "bg-canvas text-ink" : ""}`}
      >
        <Bell className="size-4.5" aria-hidden="true" />
        {count > 0 && (
          <span className="tabular absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger-600 px-1 text-[10px] leading-none font-semibold text-on-brand ring-2 ring-surface">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="أهم التنبيهات"
          className="fixed inset-x-4 top-16 z-40 animate-pop-in overflow-hidden rounded-xl border border-line bg-surface shadow-popover sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">التنبيهات</p>
            {total > 0 && <span className="text-xs text-ink-subtle">{alertsCountLabel(total)}</span>}
          </div>

          {alerts.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-8 text-center">
              <ShieldCheck className="size-6 text-success-700" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-ink">لا تنبيهات تحتاج مراجعتك</p>
              <p className="mt-0.5 text-xs text-ink-muted">سنعرض هنا أي مهمة تتأخر أو يقترب موعدها.</p>
            </div>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {alerts.map((a) => {
                const Icon = ALERT_ICONS[a.type];
                return (
                  <li key={a.key}>
                    <Link
                      href={a.href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 transition-colors outline-none hover:bg-surface-muted focus-visible:bg-surface-muted"
                    >
                      <span
                        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${SEVERITY_STYLE[a.severity].icon}`}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="line-clamp-2 min-w-0 text-[13px] leading-5 text-ink">{a.message_ar}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            href="/dashboard/alerts"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 border-t border-line bg-surface-muted px-4 py-2.5 text-sm font-medium text-brand-700 transition-colors outline-none hover:bg-canvas hover:text-brand-800 focus-visible:bg-canvas"
          >
            عرض الكل
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
