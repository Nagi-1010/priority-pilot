"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { findNavItem } from "./nav";

/** Breadcrumb + page title, derived from the nav config and the current path. */
export function PageTitle() {
  const pathname = usePathname();
  const item = findNavItem(pathname);
  const title = item?.label ?? "لوحة التحكم";
  const isHome = pathname === "/dashboard";

  return (
    <div className="min-w-0">
      <nav aria-label="مسار التنقل" className="hidden sm:block">
        <ol className="flex items-center gap-1 text-xs text-ink-subtle">
          <li>
            <Link href="/dashboard" className="transition-colors hover:text-ink-muted">
              مساحة العمل
            </Link>
          </li>
          {!isHome && (
            <>
              <li aria-hidden="true">
                <ChevronLeft className="size-3" />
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
