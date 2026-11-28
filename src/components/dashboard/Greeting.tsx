import { CalendarDays } from "lucide-react";
import { getT } from "@/i18n/server";
import { TIME_ZONE } from "@/lib/dashboard/dates";

function isMorning(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  return hour < 12;
}

/** Greeting and today's date only. */
export async function Greeting({ name, today }: { name: string; today: string }) {
  const t = await getT();
  const firstName = name.trim().split(/\s+/)[0] ?? name;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
        {t(isMorning(new Date()) ? "dashboard.greeting.morning" : "dashboard.greeting.evening", { name: firstName })}
      </h1>
      <p className="tabular inline-flex w-fit items-center gap-2 text-sm text-ink-muted">
        <CalendarDays className="size-4 text-brand-500" aria-hidden="true" />
        {t.date(today, "long")}
      </p>
    </div>
  );
}
