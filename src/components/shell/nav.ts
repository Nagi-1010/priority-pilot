import {
  Bell,
  CalendarCheck,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "@/i18n/translate";

export type NavItem = {
  href: string;
  label: MessageKey;
  icon: LucideIcon;
  /** Shown greyed out with a «قريبًا» badge and not clickable (page not built yet). */
  soon?: boolean;
};

export type NavGroup = { label: MessageKey; items: NavItem[] };

/** Single source of truth for the sidebar, the mobile drawer and the breadcrumb. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "nav.groups.workspace",
    items: [
      { href: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard },
      { href: "/dashboard/today", label: "nav.today", icon: CalendarCheck },
      { href: "/dashboard/tasks", label: "nav.tasks", icon: ListTodo },
      { href: "/dashboard/projects", label: "nav.projects", icon: FolderKanban },
    ],
  },
  {
    label: "nav.groups.analysis",
    items: [
      { href: "/dashboard/priorities", label: "nav.priorities", icon: Target },
      { href: "/dashboard/alerts", label: "nav.alerts", icon: Bell },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/dashboard/settings",
  label: "nav.settings",
  icon: Settings,
};

export const ALL_NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];

export function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => isActive(pathname, item.href));
}
