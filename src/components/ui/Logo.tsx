"use client";

import { useT } from "@/i18n/client";

/** Brand mark «القائمة الصاعدة»: bars of decreasing priority with a rising arrow. Mirrored in RTL. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} rtl:-scale-x-100`}
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="10" y="12" width="28" height="9" rx="4.5" fill="currentColor" />
      <rect x="10" y="28" width="22" height="9" rx="4.5" />
      <rect x="10" y="44" width="16" height="9" rx="4.5" />
      <path d="M50 50V14" />
      <path d="M43 21l7-7 7 7" />
    </svg>
  );
}

export function Logo({ showName = true }: { showName?: boolean }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-8 place-items-center text-brand-700">
        <LogoMark />
      </span>
      {showName && <span className="text-base font-semibold tracking-tight text-ink">{t("app.name")}</span>}
    </span>
  );
}
