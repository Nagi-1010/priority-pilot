"use client";

import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/i18n/client";
import { findNavGroup, findNavItem } from "./nav";

/** Breadcrumb (section › page) + page title, derived from the nav config and the current path. */
export function PageTitle() {
  const pathname = usePathname();
  const t = useT();
  const item = findNavItem(pathname);
  const group = findNavGroup(pathname);
  const title = t(item?.label ?? "nav.dashboard");

  return (
    <div className="min-w-0">
      {group && (
        <nav aria-label={t("nav.breadcrumb")} className="hidden sm:block">
          <ol className="flex items-center gap-1 text-xs text-ink-subtle">
            <li>{t(group.label)}</li>
            <li aria-hidden="true">
              <ChevronLeft className="size-3 ltr:-scale-x-100" />
            </li>
            <li aria-current="page" className="text-ink-muted">
              {title}
            </li>
          </ol>
        </nav>
      )}
      <p className="truncate text-base leading-6 font-semibold text-ink">{title}</p>
    </div>
  );
}
