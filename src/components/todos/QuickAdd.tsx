"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useT } from "@/i18n/client";
import type { TodoSchedule } from "@/app/[lang]/dashboard/todos/actions";
import type { TodoList } from "@/lib/todos/lists";
import type { Repeat } from "@/lib/todos/recurrence";
import { DateChip, ListChip, ReminderChip, RepeatChip } from "./pickers";

export const QUICK_ADD_ID = "todo-quick-add";

export type QuickAddOptions = TodoSchedule & { listId: string | null };

/**
 * One line + Enter. Once something is typed, quick chips appear under it: list, start date,
 * due date, reminder and repeat (To Do style). Smart lists pre-fill: «مخطط» → due today.
 */
export function QuickAdd({
  today,
  lists,
  defaultListId,
  defaultDue,
  onAdd,
}: {
  today: string;
  lists: TodoList[];
  defaultListId: string | null;
  defaultDue: string | null;
  onAdd: (title: string, opts: QuickAddOptions) => void;
}) {
  const t = useT();
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [listId, setListId] = useState(defaultListId);
  const [due, setDue] = useState(defaultDue);
  const [start, setStart] = useState<string | null>(null);
  const [remind, setRemind] = useState<string | null>(null);
  const [repeat, setRepeat] = useState<Repeat | null>(null);
  const showChips = text.trim() !== "" || listId !== defaultListId || due !== defaultDue || start || remind || repeat;

  // After a chip is picked, typing continues in the line.
  const refocus = () => requestAnimationFrame(() => ref.current?.focus());

  function reset() {
    setText("");
    setListId(defaultListId);
    setDue(defaultDue);
    setStart(null);
    setRemind(null);
    setRepeat(null);
  }

  function submit() {
    const title = text.trim();
    if (!title) return;
    onAdd(title, {
      listId,
      dueDate: due ?? (repeat ? today : null),
      startDate: start,
      remindAt: remind,
      repeat,
    });
    reset();
  }

  return (
    // Not a <form>: the chip menus hold their own small forms.
    <div
      className="rounded-lg border border-line bg-surface shadow-card focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100"
    >
      <div className="flex items-center gap-3 px-3">
        <Plus className="size-5 shrink-0 text-brand-700" aria-hidden="true" />
        <input
          ref={ref}
          id={QUICK_ADD_ID}
          name="title"
          dir="auto"
          maxLength={200}
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
            if (e.key === "Escape" && text) {
              e.preventDefault();
              reset();
            }
          }}
          placeholder={t("todos.addPlaceholder")}
          aria-label={t("todos.addPlaceholder")}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle auto-dir focus-visible:outline-none"
        />
      </div>
      {showChips && (
        <div className="flex animate-fade-in flex-wrap items-center gap-1 border-t border-line px-2 py-1.5">
          <ListChip lists={lists} value={listId} onChange={(v) => (setListId(v), refocus())} />
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-line" />
          <DateChip kind="start" today={today} value={start} onChange={(v) => (setStart(v), refocus())} />
          <DateChip kind="due" today={today} value={due} onChange={(v) => (setDue(v), refocus())} />
          <ReminderChip today={today} value={remind} onChange={(v) => (setRemind(v), refocus())} />
          <RepeatChip today={today} anchor={due ?? today} value={repeat} onChange={(v) => (setRepeat(v), refocus())} />
        </div>
      )}
    </div>
  );
}
