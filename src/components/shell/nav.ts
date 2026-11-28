import {
  Bell,
  CalendarCheck,
  ChartColumn,
  CircleGauge,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  ListTodo,
  Repeat,
  Settings,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "@/i18n/translate";

export type NavItem = {
  href: string;
  label: MessageKey;
  icon: LucideIcon;
  /** Shown greyed out with a «قريبًا» badge and not clickable (its page ships in a later step). */
  soon?: boolean;
  /** Not shown at all yet (reserved place; the page ships in a later session). */
  hidden?: boolean;
};

export type NavGroup = { label: MessageKey; items: NavItem[] };

/**
 * Single source of truth for the sidebar, the mobile drawer and the breadcrumb.
 * Sections are groups with their pages under them; settings sit at the bottom.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "nav.groups.workspace",
    items: [
      { href: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard },
      { href: "/dashboard/today", label: "nav.today", icon: CalendarCheck },
      { href: "/dashboard/tasks", label: "nav.tasks", icon: ListTodo },
      { href: "/dashboard/projects", label: "nav.projects", icon: FolderKanban },
      // Opened from the dashboard's «حالة المهام» card; listed only for the page title.
      { href: "/dashboard/status", label: "nav.status", icon: CircleGauge, hidden: true },
    ],
  },
  {
    label: "nav.groups.analysis",
    items: [
      { href: "/dashboard/priorities", label: "nav.priorities", icon: Target },
      { href: "/dashboard/alerts", label: "nav.alerts", icon: Bell },
      // The weekly report is built in 08.1 و.
      { href: "/dashboard/ai", label: "nav.ai", icon: Sparkles },
      { href: "/dashboard/reports", label: "nav.weeklyReport", icon: ChartColumn, soon: true },
    ],
  },
  {
    label: "nav.groups.personal",
    items: [
      // Session 08.2.
      { href: "/dashboard/todos", label: "nav.todos", icon: ListChecks, hidden: true },
      { href: "/dashboard/habits", label: "nav.habits", icon: Repeat, hidden: true },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/dashboard/settings",
  label: "nav.settings",
  icon: Settings,
};

/** Groups as the menu shows them: hidden items dropped, empty groups left out. */
export const VISIBLE_NAV_GROUPS: NavGroup[] = NAV_GROUPS.map((g) => ({
  ...g,
  items: g.items.filter((item) => !item.hidden),
})).filter((g) => g.items.length > 0);

export const ALL_NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];

export function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => isActive(pathname, item.href));
}

/** The section a page belongs to (for the breadcrumb); settings have none. */
export function findNavGroup(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((g) => g.items.some((item) => isActive(pathname, item.href)));
}
