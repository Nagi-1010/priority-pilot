"use client";

import { useT } from "@/i18n/client";
import Link from "next/link";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { NavLinks } from "./NavLinks";
import { useSidebarCollapsed } from "./useSidebarCollapsed";

/** Desktop sidebar (right side in RTL). Hidden below `lg`, where the drawer takes over. */
export function Sidebar() {
  const { collapsed, toggle } = useSidebarCollapsed();
  const t = useT();

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-e border-line bg-surface transition-[width] duration-200 ease-out lg:flex print:hidden ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      <div className={`flex h-16 items-center border-b border-line ${collapsed ? "justify-center px-2" : "px-5"}`}>
        <Link
          href="/dashboard"
          aria-label={`${t("app.name")} — ${t("nav.dashboard")}`}
          className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
        >
          <Logo showName={!collapsed} />
        </Link>
      </div>

      <NavLinks collapsed={collapsed} />

      <div className={`border-t border-line p-3 ${collapsed ? "flex justify-center" : ""}`}>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
          title={collapsed ? t("nav.expand") : t("nav.collapse")}
          className={`flex h-9 items-center gap-3 rounded-lg text-sm text-ink-subtle transition-colors outline-none hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-200 ${
            collapsed ? "w-9 justify-center" : "w-full px-3"
          }`}
        >
          {collapsed ? (
            <PanelRightOpen className="ltr:-scale-x-100 size-4.5" aria-hidden="true" />
          ) : (
            <>
              <PanelRightClose className="ltr:-scale-x-100 size-4.5" aria-hidden="true" />
              <span>{t("nav.collapse")}</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
