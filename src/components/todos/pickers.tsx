"use client";

import { useState, type ReactNode } from "react";
import {
  Bell,
  CalendarArrowUp,
  CalendarDays,
  CalendarX,
  Check,
  List,
  Repeat as RepeatIcon,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import { addDays, TIME_ZONE } from "@/lib/dashboard/dates";
import type { TodoList } from "@/lib/todos/lists";
import {
  presetRepeat,
  REPEAT_PRESETS,
  REPEAT_UNITS,
  repeatPreset,
  type Repeat,
  type RepeatUnit,
} from "@/lib/todos/recurrence";
import { duePresets, reminderPresets, riyadhInstant, riyadhParts } from "@/lib/todos/when";
import { ListGlyph } from "./ListGlyph";
import { MenuItem, MenuSeparator, Popover } from "./Popover";

/** A Sunday, to name weekdays 0…6 in the reader's language. */
const SUNDAY = "2026-11-29";

/** Labels for dates, reminders and repeat rules, relative to `today` (Riyadh). */
export function useWhen(today: string) {
  const t = useT();
  const time = new Intl.DateTimeFormat(intlLocale(t.locale), { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
  const day = (iso: string) =>
    iso === today ? t("todos.when.today") : iso === addDays(today, 1) ? t("todos.when.tomorrow") : t.date(iso, "short");
  const weekday = (d: number) => t.date(addDays(SUNDAY, d), "weekdayShort");
  return {
    day,
    weekday,
    reminder: (iso: string) => `${day(riyadhParts(iso).date)}${t("common.listSeparator")}${time.format(new Date(iso))}`,
    time: (iso: string) => time.format(new Date(iso)),
    repeat(r: Repeat): string {
      const preset = repeatPreset(r);
      if (preset !== "custom") return t(`todos.repeat.${preset}` as const);
      const unitKey = { day: "everyDays", week: "everyWeeks", month: "everyMonths", year: "everyYears" } as const;
      const every = t(`todos.repeat.${unitKey[r.unit]}` as const, { count: r.every });
      if (r.unit !== "week" || !r.days?.length) return every;
      return t("todos.repeat.onDays", { every, days: r.days.map(weekday).join(t("common.listSeparator")) });
    },
  };
}

// ── Chip (the trigger) ──────────────────────────────────────────────────────

const chipBase =
  "inline-flex h-8 max-w-48 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-200";

export function chipClasses(set: boolean, tone: "brand" | "danger" = "brand") {
  if (!set) return `${chipBase} text-ink-muted hover:bg-canvas hover:text-ink`;
  return tone === "danger"
    ? `${chipBase} bg-danger-50 text-danger-700 ring-1 ring-danger-200`
    : `${chipBase} bg-brand-50 text-brand-700 ring-1 ring-brand-200`;
}

function ChipContent({ icon: Icon, text }: { icon: LucideIcon; text?: string }) {
  return (
    <>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {text && <span className="truncate">{text}</span>}
    </>
  );
}

// ── Date (due / start) ──────────────────────────────────────────────────────

/** «اليوم / غدًا / الأسبوع القادم / اختر تاريخًا» (+ «إزالة»). */
export function DateOptions({
  today,
  value,
  onPick,
}: {
  today: string;
  value: string | null;
  onPick: (iso: string | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const p = duePresets(today);
  return (
    <>
      <MenuItem icon={<CalendarDays className="size-4" aria-hidden="true" />} hint={w.weekday(new Date(`${p.today}T00:00:00Z`).getUTCDay())} onClick={() => onPick(p.today)}>
        {t("todos.when.today")}
      </MenuItem>
      <MenuItem icon={<CalendarArrowUp className="size-4" aria-hidden="true" />} hint={w.weekday(new Date(`${p.tomorrow}T00:00:00Z`).getUTCDay())} onClick={() => onPick(p.tomorrow)}>
        {t("todos.when.tomorrow")}
      </MenuItem>
      <MenuItem icon={<CalendarDays className="size-4" aria-hidden="true" />} hint={t.date(p.nextWeek, "short")} onClick={() => onPick(p.nextWeek)}>
        {t("todos.when.nextWeek")}
      </MenuItem>
      <MenuSeparator />
      <label className="block space-y-1.5 px-2.5 py-1.5 text-sm text-ink-muted">
        <span className="block">{t("todos.when.pickDate")}</span>
        <input
          type="date"
          defaultValue={value ?? ""}
          onChange={(e) => e.currentTarget.value && onPick(e.currentTarget.value)}
          className="tabular h-9 w-full min-w-0 rounded-md border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-brand-500"
        />
      </label>
      {value && (
        <>
          <MenuSeparator />
          <MenuItem danger icon={<CalendarX className="size-4" aria-hidden="true" />} onClick={() => onPick(null)}>
            {t("todos.when.remove")}
          </MenuItem>
        </>
      )}
    </>
  );
}

export function DateChip({
  kind,
  today,
  value,
  onChange,
}: {
  kind: "due" | "start";
  today: string;
  value: string | null;
  onChange: (iso: string | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const label = t(kind === "due" ? "todos.chips.due" : "todos.chips.start");
  const late = kind === "due" && value !== null && value < today;
  return (
    <Popover
      label={value ? `${label}: ${w.day(value)}` : label}
      buttonClassName={chipClasses(Boolean(value), late ? "danger" : "brand")}
      button={<ChipContent icon={kind === "due" ? CalendarDays : CalendarArrowUp} text={value ? w.day(value) : undefined} />}
    >
      {(close) => (
        <DateOptions
          today={today}
          value={value}
          onPick={(v) => {
            onChange(v);
            close();
          }}
        />
      )}
    </Popover>
  );
}

// ── Reminder ────────────────────────────────────────────────────────────────

export function ReminderOptions({
  today,
  value,
  onPick,
}: {
  today: string;
  value: string | null;
  onPick: (iso: string | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const p = reminderPresets();
  const initial = value ? riyadhParts(value) : { date: addDays(today, 1), time: "09:00" };
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  return (
    <>
      {p.laterToday && (
        <MenuItem icon={<Bell className="size-4" aria-hidden="true" />} hint={w.time(p.laterToday)} onClick={() => onPick(p.laterToday)}>
          {t("todos.when.laterToday")}
        </MenuItem>
      )}
      <MenuItem icon={<Bell className="size-4" aria-hidden="true" />} hint={w.time(p.tomorrow)} onClick={() => onPick(p.tomorrow)}>
        {t("todos.when.tomorrowAt")}
      </MenuItem>
      <MenuItem
        icon={<Bell className="size-4" aria-hidden="true" />}
        hint={`${t.date(riyadhParts(p.nextWeek).date, "short")} ${w.time(p.nextWeek)}`}
        onClick={() => onPick(p.nextWeek)}
      >
        {t("todos.when.nextWeekAt")}
      </MenuItem>
      <MenuSeparator />
      <form
        className="space-y-2 px-2.5 py-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (date && time) onPick(riyadhInstant(date, time));
        }}
      >
        <p className="text-sm text-ink-muted">{t("todos.when.pickDateTime")}</p>
        {/* Stacked: a phone's date field needs the full width. */}
        <div className="grid grid-cols-1 gap-1.5">
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.currentTarget.value)}
            aria-label={t("todos.when.pickDate")}
            className="tabular h-9 w-full min-w-0 rounded-md border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-brand-500"
          />
          <input
            type="time"
            required
            value={time}
            onChange={(e) => setTime(e.currentTarget.value)}
            aria-label={t("todos.chips.remind")}
            className="tabular h-9 w-full min-w-0 rounded-md border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-brand-500"
          />
        </div>
        <button
          type="submit"
          className="h-8 w-full rounded-lg bg-brand-600 text-sm font-medium text-on-brand transition-colors hover:bg-brand-700"
        >
          {t("todos.when.set")}
        </button>
      </form>
      {value && (
        <>
          <MenuSeparator />
          <MenuItem danger icon={<CalendarX className="size-4" aria-hidden="true" />} onClick={() => onPick(null)}>
            {t("todos.when.remove")}
          </MenuItem>
        </>
      )}
    </>
  );
}

export function ReminderChip({
  today,
  value,
  onChange,
}: {
  today: string;
  value: string | null;
  onChange: (iso: string | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const label = t("todos.chips.remind");
  return (
    <Popover
      label={value ? `${label}: ${w.reminder(value)}` : label}
      buttonClassName={chipClasses(Boolean(value))}
      button={<ChipContent icon={Bell} text={value ? w.reminder(value) : undefined} />}
    >
      {(close) => (
        <ReminderOptions
          today={today}
          value={value}
          onPick={(v) => {
            onChange(v);
            close();
          }}
        />
      )}
    </Popover>
  );
}

// ── Repeat ──────────────────────────────────────────────────────────────────

export function RepeatOptions({
  today,
  anchor,
  value,
  onPick,
}: {
  today: string;
  /** Due date (or today): «أسبوعيًا» repeats on its weekday. */
  anchor: string;
  value: Repeat | null;
  onPick: (r: Repeat | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const current = value ? repeatPreset(value) : null;
  const [custom, setCustom] = useState(current === "custom");
  const [every, setEvery] = useState(value?.every ?? 1);
  const [unit, setUnit] = useState<RepeatUnit>(value?.unit ?? "week");
  const [days, setDays] = useState<number[]>(
    value?.days ?? [new Date(`${anchor}T00:00:00Z`).getUTCDay()],
  );

  if (custom) {
    return (
      <form
        className="space-y-3 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          onPick({ unit, every: Math.min(99, Math.max(1, every || 1)), days: unit === "week" && days.length ? days : null });
        }}
      >
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <span>{t("todos.repeat.every")}</span>
          <input
            type="number"
            min={1}
            max={99}
            value={every}
            onChange={(e) => setEvery(Number(e.currentTarget.value))}
            aria-label={t("todos.repeat.every")}
            className="tabular h-8 w-14 rounded-md border border-line bg-surface px-1.5 text-center text-sm text-ink outline-none focus:border-brand-500"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.currentTarget.value as RepeatUnit)}
            aria-label={t("todos.repeat.custom")}
            className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-1.5 text-sm text-ink outline-none focus:border-brand-500"
          >
            {REPEAT_UNITS.map((u) => (
              <option key={u} value={u}>
                {t(`todos.repeat.unit.${u}` as const)}
              </option>
            ))}
          </select>
        </div>
        {unit === "week" && (
          <fieldset>
            <legend className="mb-1.5 text-xs text-ink-subtle">{t("todos.repeat.on")}</legend>
            <div className="grid grid-cols-7 gap-1">
              {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDays((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d].sort()))}
                    className={`h-8 rounded-md text-[0.6875rem] font-medium transition-colors ${
                      on ? "bg-brand-600 text-on-brand" : "border border-line text-ink-muted hover:bg-canvas"
                    }`}
                  >
                    {w.weekday(d)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <button
          type="submit"
          className="h-8 w-full rounded-lg bg-brand-600 text-sm font-medium text-on-brand transition-colors hover:bg-brand-700"
        >
          {t("todos.repeat.save")}
        </button>
      </form>
    );
  }

  return (
    <>
      {REPEAT_PRESETS.map((p) => (
        <MenuItem
          key={p}
          icon={current === p ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : <RepeatIcon className="size-4" aria-hidden="true" />}
          onClick={() => onPick(presetRepeat(p, anchor))}
        >
          {t(`todos.repeat.${p}` as const)}
        </MenuItem>
      ))}
      <MenuItem
        icon={current === "custom" ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : <RepeatIcon className="size-4" aria-hidden="true" />}
        hint={current === "custom" && value ? w.repeat(value) : undefined}
        onClick={() => setCustom(true)}
      >
        {t("todos.repeat.custom")}
      </MenuItem>
      {value && (
        <>
          <MenuSeparator />
          <MenuItem danger icon={<CalendarX className="size-4" aria-hidden="true" />} onClick={() => onPick(null)}>
            {t("todos.when.remove")}
          </MenuItem>
        </>
      )}
    </>
  );
}

export function RepeatChip({
  today,
  anchor,
  value,
  onChange,
}: {
  today: string;
  anchor: string;
  value: Repeat | null;
  onChange: (r: Repeat | null) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const label = t("todos.chips.repeat");
  return (
    <Popover
      label={value ? `${label}: ${w.repeat(value)}` : label}
      buttonClassName={chipClasses(Boolean(value))}
      button={<ChipContent icon={RepeatIcon} text={value ? w.repeat(value) : undefined} />}
    >
      {(close) => (
        <RepeatOptions
          today={today}
          anchor={anchor}
          value={value}
          onPick={(r) => {
            onChange(r);
            close();
          }}
        />
      )}
    </Popover>
  );
}

// ── List ────────────────────────────────────────────────────────────────────

/** «المهام» (null) + the user's lists. */
export function ListOptions({
  lists,
  value,
  onPick,
}: {
  lists: TodoList[];
  value: string | null;
  onPick: (id: string | null) => void;
}) {
  const t = useT();
  const item = (id: string | null, name: string, glyph: ReactNode) => (
    <MenuItem
      key={id ?? "tasks"}
      icon={glyph}
      hint={value === id ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : undefined}
      onClick={() => onPick(id)}
    >
      <span dir="auto" className="auto-dir">
        {name}
      </span>
    </MenuItem>
  );
  return (
    <div className="max-h-72 overflow-y-auto">
      {item(null, t("todos.lists.tasks"), <List className="size-4" aria-hidden="true" />)}
      {lists.map((l) => item(l.id, l.name, <ListGlyph list={l} />))}
    </div>
  );
}

export function ListChip({
  lists,
  value,
  onChange,
}: {
  lists: TodoList[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const t = useT();
  const list = lists.find((l) => l.id === value);
  const name = list?.name ?? t("todos.lists.tasks");
  return (
    <Popover
      label={`${t("todos.chips.list")}: ${name}`}
      buttonClassName={chipClasses(false)}
      button={
        <>
          {list ? <ListGlyph list={list} /> : <List className="size-4 shrink-0" aria-hidden="true" />}
          <span dir="auto" className="truncate auto-dir">
            {name}
          </span>
        </>
      }
    >
      {(close) => (
        <ListOptions
          lists={lists}
          value={value}
          onPick={(id) => {
            onChange(id);
            close();
          }}
        />
      )}
    </Popover>
  );
}

