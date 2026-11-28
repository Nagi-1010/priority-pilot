"use client";

import { useT } from "@/i18n/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { findNavItem } from "./nav";

/** Breadcrumb + page title, derived from the nav config and the current path. */
export function PageTitle() {
  const pathname = usePathname();
  const t = useT();
  const item = findNavItem(pathname);
  const title = t(item?.label ?? "nav.dashboard");
  const isHome = pathname === "/dashboard";

  return (
    <div className="min-w-0">
      <nav aria-label={t("nav.breadcrumb")} className="hidden sm:block">
        <ol className="flex items-center gap-1 text-xs text-ink-subtle">
          <li>
            <Link href="/dashboard" className="transition-colors hover:text-ink-muted">
              {t("nav.groups.workspace")}
            </Link>
          </li>
          {!isHome && (
            <>
              <li aria-hidden="true">
                <ChevronLeft className="ltr:-scale-x-100 size-3" />
              </li>
              <li aria-current="page" className="text-ink-muted">
                {title}
              </li>
            </>
          )}
        </ol>
      </nav>
      <p className="truncate text-base leading-6 font-semibold text-ink">{title}</p>
    </div>
  );
}
