import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import { overdueCountLabel } from "@/lib/alerts/alerts";

/** Slim strip under the greeting when open tasks are past due. Renders nothing at zero. */
export function OverdueBanner({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-danger-200 bg-danger-50 px-4 py-2.5"
    >
      <p className="flex items-center gap-2 text-sm text-danger-700">
        <Clock className="size-4 shrink-0" aria-hidden="true" />
        <span>
          لديك <span className="font-semibold">{overdueCountLabel(count)}</span> تجاوزت موعدها.
        </span>
      </p>
      <Link
        href="/dashboard/alerts"
        className="inline-flex items-center gap-1 rounded text-sm font-medium text-danger-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-danger-200"
      >
        عرض التنبيهات
        <ArrowLeft className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
