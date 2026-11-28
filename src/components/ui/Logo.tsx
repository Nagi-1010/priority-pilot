"use client";

import { useT } from "@/i18n/client";
/** Brand mark: three stacked bars of decreasing priority. */
export function Logo({ showName = true }: { showName?: boolean }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-on-brand shadow-sm">
        <svg viewBox="0 0 20 20" className="size-4.5" fill="currentColor" aria-hidden="true">
          <rect x="3" y="3.5" width="14" height="3" rx="1.5" />
          <rect x="3" y="8.5" width="10" height="3" rx="1.5" opacity="0.8" />
          <rect x="3" y="13.5" width="6" height="3" rx="1.5" opacity="0.6" />
        </svg>
      </span>
      {showName && <span className="text-base font-semibold tracking-tight text-ink">{t("app.name")}</span>}
    </span>
  );
}
