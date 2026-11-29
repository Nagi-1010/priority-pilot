"use client";

import { useRef, type ReactNode } from "react";
import { Bell, CalendarArrowUp, CalendarDays, Check, GripVertical, NotebookText, Repeat, Star, Sun } from "lucide-react";
import { useT } from "@/i18n/client";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import type { Todo } from "@/lib/todos/lists";
import { IconButton } from "@/components/ui/IconButton";
import { useWhen } from "./pickers";

export function TodoCheck({ done, onToggle, label }: { done: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={onToggle}
      className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
        done ? "border-brand-600 bg-brand-600 text-on-brand" : "border-line-strong text-transparent hover:border-brand-500 hover:text-brand-500"
      }`}
    >
      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
    </button>
  );
}

export function StarButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  const t = useT();
  return (
    <IconButton
      label={t(on ? "todos.unstar" : "todos.star")}
      aria-pressed={on}
      onClick={onClick}
      className={on ? "text-brand-700" : ""}
    >
      <Star className={`size-4 ${on ? "fill-brand-500 text-brand-500" : ""}`} aria-hidden="true" />
    </IconButton>
  );
}

type DragHandle = {
  onPointerDown: React.PointerEventHandler<HTMLElement>;
  onPointerMove: React.PointerEventHandler<HTMLElement>;
  onPointerUp: React.PointerEventHandler<HTMLElement>;
  onPointerCancel: React.PointerEventHandler<HTMLElement>;
  onKeyDown: React.KeyboardEventHandler<HTMLElement>;
};

const LONG_PRESS_MS = 550;

/**
 * A to-do row: check, title, a small line under it (list · «يومي» · steps «1 من 3» · start ·
 * due (red when late) · bell · repeat · note), star, and a drag handle when manual order is on.
 * Right click (or a long press on touch) opens the row menu.
 */
export function TodoRow({
  todo,
  today,
  striking,
  selected,
  cursor = false,
  list,
  showMyDay,
  steps,
  drag,
  dragging,
  onToggle,
  onStar,
  onOpen,
  onMenu,
}: {
  todo: Todo;
  today: string;
  striking: boolean;
  selected: boolean;
  /** The keyboard cursor (↑ / ↓) is on this row. */
  cursor?: boolean;
  list?: { name: string; glyph: ReactNode };
  showMyDay: boolean;
  steps?: { done: number; total: number };
  drag?: DragHandle;
  dragging: boolean;
  onToggle: () => void;
  onStar: () => void;
  onOpen: () => void;
  onMenu: (x: number, y: number) => void;
}) {
  const t = useT();
  const w = useWhen(today);
  const press = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null);
  const done = todo.done || striking;
  const overdue = !todo.done && todo.due_date !== null && todo.due_date < today;

  const meta: ReactNode[] = [];
  if (list)
    meta.push(
      <span key="l" className="inline-flex min-w-0 items-center gap-1">
        {list.glyph}
        <span className="truncate auto-dir" dir="auto">
          {list.name}
        </span>
      </span>,
    );
  if (showMyDay)
    meta.push(
      <span key="d" className="inline-flex items-center gap-1">
        <Sun className="size-3" aria-hidden="true" />
        {t("todos.lists.myday")}
      </span>,
    );
  if (steps?.total)
    meta.push(
      <span key="s" className="tabular">
        {t("todos.stepsOf", { done: steps.done, total: steps.total })}
      </span>,
    );
  if (todo.start_date && !todo.done && todo.start_date > today)
    meta.push(
      <span key="st" className="inline-flex items-center gap-1">
        <CalendarArrowUp className="size-3" aria-hidden="true" />
        {t("todos.when.startsOn", { date: w.day(todo.start_date) })}
      </span>,
    );
  if (todo.due_date)
    meta.push(
      <span key="due" className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger-700" : ""}`}>
        <CalendarDays className="size-3" aria-hidden="true" />
        {t(relativeDueLabel(todo.due_date, today))}
      </span>,
    );
  if (todo.remind_at && !todo.done)
    meta.push(
      <Bell
        key="r"
        className="size-3"
        role="img"
        aria-label={`${t("todos.row.reminder")}: ${w.reminder(todo.remind_at)}`}
      />,
    );
  if (todo.repeat_unit)
    meta.push(
      <Repeat
        key="rep"
        className="size-3"
        role="img"
        aria-label={`${t("todos.row.repeats")}: ${w.repeat({ unit: todo.repeat_unit, every: todo.repeat_every, days: todo.repeat_days })}`}
      />,
    );
  if (todo.note) meta.push(<NotebookText key="n" className="size-3" role="img" aria-label={t("todos.hasNote")} />);

  const clearPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
  };

  return (
    <li
      data-todo-id={todo.id}
      onContextMenu={(e) => {
        e.preventDefault();
        onMenu(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch") return;
        const { clientX: x, clientY: y } = e;
        press.current = {
          x,
          y,
          fired: false,
          timer: window.setTimeout(() => {
            if (press.current) press.current.fired = true;
            onMenu(x, y);
          }, LONG_PRESS_MS),
        };
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) clearPress();
      }}
      onPointerUp={clearPress}
      onPointerCancel={clearPress}
      onClickCapture={(e) => {
        // A long press opened the menu: the click that follows must not also open the to-do.
        if (press.current?.fired) {
          e.stopPropagation();
          e.preventDefault();
          press.current = null;
        }
      }}
      className={`group flex items-center gap-2 rounded-lg border bg-surface py-2.5 ps-3 pe-1.5 shadow-card transition-[border-color,box-shadow] select-none ${
        dragging
          ? "relative z-10 border-brand-500 shadow-popover"
          : selected
            ? "border-brand-200 bg-brand-50/40"
            : "border-line hover:border-line-strong"
      } ${cursor ? "ring-2 ring-brand-300" : ""}`}
    >
      <TodoCheck done={done} onToggle={onToggle} label={todo.title} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 ps-1 text-start select-text">
        <p className={`truncate text-sm auto-dir ${done ? "text-ink-subtle" : "text-ink"}`} dir="auto">
          <span className="strike" data-done={done}>
            {todo.title}
          </span>
        </p>
        {meta.length > 0 && (
          <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-subtle">
            {meta}
          </span>
        )}
      </button>
      <StarButton on={todo.important} onClick={onStar} />
      {drag && (
        <button
          type="button"
          aria-label={t("todos.row.drag")}
          title={t("todos.row.drag")}
          {...drag}
          className="grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-ink-subtle opacity-100 transition-opacity outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-200 active:cursor-grabbing md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
