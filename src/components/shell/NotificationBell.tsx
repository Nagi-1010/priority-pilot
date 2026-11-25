import Link from "next/link";
import { Bell } from "lucide-react";
import { iconButtonClasses } from "@/components/ui/IconButton";
import { getOverdueCount } from "@/lib/dashboard/queries";

/** Bell with a badge for overdue open tasks (hidden at zero). Render inside <Suspense>. */
export async function NotificationBell() {
  const count = await getOverdueCount();
  return <BellLink count={count} />;
}

export function BellLink({ count = 0 }: { count?: number }) {
  const label = count > 0 ? `التنبيهات — ${count} مهام متأخرة` : "التنبيهات";
  return (
    <Link href="/dashboard/alerts" aria-label={label} title={label} className={iconButtonClasses}>
      <Bell className="size-4.5" aria-hidden="true" />
      {count > 0 && (
        <span className="tabular absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger-600 px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-surface">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
