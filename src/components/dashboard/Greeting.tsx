import { CalendarDays } from "lucide-react";
import { TIME_ZONE, formatLongDate } from "@/lib/dashboard/dates";

function salutation(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  return hour < 12 ? "صباح الخير" : "مساء الخير";
}

type GreetingProps = { name: string; today: string; message: string };

export function Greeting({ name, today, message }: GreetingProps) {
  const firstName = name.trim().split(/\s+/)[0] ?? name;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
          {salutation(new Date())}، {firstName}
        </h1>
        <p className="text-sm leading-6 text-ink-muted">{message}</p>
      </div>
      <p className="tabular inline-flex w-fit items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted shadow-card">
        <CalendarDays className="size-3.5 text-brand-500" aria-hidden="true" />
        {formatLongDate(today)}
      </p>
    </div>
  );
}
