"use client";

import { useT } from "@/i18n/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_ITEM, VISIBLE_NAV_GROUPS, isActive, type NavItem } from "./nav";

type NavLinksProps = {
  collapsed?: boolean;
  onNavigate?: () => void;
};

/** The grouped navigation list, shared by the desktop sidebar and the mobile drawer. */
export function NavLinks({ collapsed = false, onNavigate }: NavLinksProps) {
  const pathname = usePathname();
  const t = useT();

  return (
    <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {VISIBLE_NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {collapsed ? (
            <div className="mx-auto mb-2 h-px w-6 bg-line" aria-hidden="true" />
          ) : (
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-ink-subtle ltr:uppercase">{t(group.label)}</p>
          )}
          <ul className="space-y-0.5" aria-label={t(group.label)}>
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={isActive(pathname, item.href)} collapsed={collapsed} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="mt-auto border-t border-line pt-3">
        <NavLink
          item={SETTINGS_ITEM}
          active={isActive(pathname, SETTINGS_ITEM.href)}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      </div>
    </nav>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const t = useT();
  const Icon = item.icon;
  const label = t(item.label);
  if (item.soon) {
    return (
      <span
        aria-disabled="true"
        title={collapsed ? `${label} — ${t("common.soon")}` : undefined}
        className={`flex h-9 cursor-not-allowed items-center gap-3 rounded-lg text-sm font-medium text-ink-subtle select-none ${
          collapsed ? "justify-center px-0" : "px-3"
        }`}
      >
        <Icon className="size-4.5 shrink-0 opacity-70" aria-hidden="true" />
        {collapsed ? (
          <span className="sr-only">
            {label} ({t("common.soon")})
          </span>
        ) : (
          <>
            <span className="truncate">{label}</span>
            <span className="ms-auto rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted ring-1 ring-line ring-inset">
              {t("common.soon")}
            </span>
          </>
        )}
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={[
        "group relative flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors outline-none",
        "focus-visible:ring-2 focus-visible:ring-brand-200",
        collapsed ? "justify-center px-0" : "px-3",
        active ? "bg-brand-50 text-brand-700" : "text-ink-muted hover:bg-canvas hover:text-ink",
      ].join(" ")}
    >
      {active && (
        <span aria-hidden="true" className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-brand-600" />
      )}
      <Icon
        className={`size-4.5 shrink-0 ${active ? "text-brand-700" : "text-ink-subtle group-hover:text-ink-muted"}`}
        aria-hidden="true"
      />
      <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
    </Link>
  );
}
