import { CalendarDays } from "lucide-react";
import { getT } from "@/i18n/server";
import type { Msg } from "@/i18n/translate";
import { TIME_ZONE } from "@/lib/dashboard/dates";

function isMorning(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  return hour < 12;
}

type GreetingProps = { name: string; today: string; message: Msg };

export async function Greeting({ name, today, message }: GreetingProps) {
  const t = await getT();
  const firstName = name.trim().split(/\s+/)[0] ?? name;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
          {t(isMorning(new Date()) ? "dashboard.greeting.morning" : "dashboard.greeting.evening", { name: firstName })}
        </h1>
        <p className="text-sm leading-6 text-ink-muted">{t(message)}</p>
      </div>
      <p className="tabular inline-flex w-fit items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted shadow-card">
        <CalendarDays className="size-3.5 text-brand-500" aria-hidden="true" />
        {t.date(today, "long")}
      </p>
    </div>
  );
}
