import { Bell } from "lucide-react";
import Link from "next/link";
import { iconButtonClasses } from "@/components/ui/IconButton";
import { getAlerts } from "@/lib/alerts/queries";
import { BellMenu } from "./BellMenu";

const MENU_SIZE = 5;

/** Bell with the real count of not-reviewed high + medium alerts. Render inside <Suspense>. */
export async function NotificationBell() {
  const { visible, attention } = await getAlerts();
  return <BellMenu count={attention} alerts={visible.slice(0, MENU_SIZE)} total={visible.length} />;
}

/** Static fallback while the count streams in: a plain link to the alerts page. */
export function BellLink() {
  return (
    <Link href="/dashboard/alerts" aria-label="التنبيهات" title="التنبيهات" className={iconButtonClasses}>
      <Bell className="size-4.5" aria-hidden="true" />
    </Link>
  );
}
