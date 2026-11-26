import {
  Bell,
  CalendarCheck,
  ChartColumn,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown greyed out with a «قريبًا» badge and not clickable (page not built yet). */
  soon?: boolean;
};

export type NavGroup = { label: string; items: NavItem[] };

/** Single source of truth for the sidebar, the mobile drawer and the breadcrumb. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "مساحة العمل",
    items: [
      { href: "/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
      { href: "/dashboard/today", label: "مهام اليوم", icon: CalendarCheck },
      { href: "/dashboard/tasks", label: "كل المهام", icon: ListTodo },
      { href: "/dashboard/projects", label: "المشاريع", icon: FolderKanban },
    ],
  },
  {
    label: "التحليل",
    items: [
      { href: "/dashboard/priorities", label: "الأولويات", icon: Target },
      { href: "/dashboard/alerts", label: "التنبيهات", icon: Bell },
      { href: "/dashboard/reports", label: "التقارير", icon: ChartColumn, soon: true },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/dashboard/settings",
  label: "الإعدادات",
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
