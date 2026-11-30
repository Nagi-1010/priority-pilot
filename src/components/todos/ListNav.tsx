"use client";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  CircleCheck,
  House,
  Infinity as InfinityIcon,
  Palette,
  Pencil,
  Plus,
  Star,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/translate";
import { createList, deleteList, renameList } from "@/app/[lang]/dashboard/todos/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton, iconButtonClasses } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { LIST_COLORS, type ListColor, type SmartList, type TodoList } from "@/lib/todos/lists";
import { LIST_FILL, LIST_ICONS, ListGlyph } from "./ListGlyph";
import { Popover } from "./Popover";

export const SMART: { key: SmartList; label: MessageKey; icon: LucideIcon; tone: string }[] = [
  { key: "myday", label: "todos.lists.myday", icon: Sun, tone: "text-warning-700" },
  { key: "important", label: "todos.lists.important", icon: Star, tone: "text-danger-700" },
  { key: "planned", label: "todos.lists.planned", icon: CalendarDays, tone: "text-info-700" },
  { key: "all", label: "todos.lists.all", icon: InfinityIcon, tone: "text-violet-700" },
  { key: "completed", label: "todos.lists.completed", icon: CircleCheck, tone: "text-success-700" },
  { key: "tasks", label: "todos.lists.tasks", icon: House, tone: "text-brand-700" },
];

export function ListNav({
  lists,
  current,
  counts,
  onSelect,
}: {
  lists: TodoList[];
  current: string;
  counts: Record<string, number>;
  onSelect: (key: string) => void;
}) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();

  const item = (key: string, label: string, glyph: React.ReactNode) => {
    const active = key === current;
    return (
      <li key={key} className="shrink-0">
        <button
          type="button"
          onClick={() => onSelect(key)}
          aria-current={active ? "page" : undefined}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
            active ? "bg-brand-50 font-medium text-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink"
          }`}
        >
          {glyph}
          <span className="max-w-40 truncate auto-dir lg:flex-1" dir="auto">
            {label}
          </span>
          {counts[key] > 0 && <span className="tabular text-xs text-ink-subtle">{counts[key]}</span>}
        </button>
      </li>
    );
  };

  return (
    <nav aria-label={t("nav.todos")} className="min-w-0">
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {SMART.map((s) => item(s.key, t(s.label), <s.icon className={`size-4 shrink-0 ${s.tone}`} aria-hidden="true" />))}
        {lists.length > 0 && <li aria-hidden="true" className="mx-1 w-px shrink-0 bg-line lg:mx-3 lg:my-2 lg:h-px lg:w-auto" />}
        {lists.map((l) => item(l.id, l.name, <ListGlyph list={l} />))}
        <li className="shrink-0">
          {adding ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
                if (!name) return setAdding(false);
                startTransition(async () => {
                  const r = await createList(name);
                  if (r.error) return toast(t(r.error), "error");
                  setAdding(false);
                  if (r.id) onSelect(r.id);
                });
              }}
            >
              <input
                name="name"
                autoFocus
                dir="auto"
                maxLength={60}
                disabled={pending}
                onBlur={(e) => !e.currentTarget.value.trim() && setAdding(false)}
                placeholder={t("todos.newListPlaceholder")}
                aria-label={t("todos.newList")}
                className="h-9 w-44 rounded-lg border border-brand-500 bg-surface px-3 text-sm text-ink outline-none ring-3 ring-brand-100 lg:w-full"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-brand-700 transition-colors hover:bg-surface-muted"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{t("todos.newList")}</span>
            </button>
          )}
        </li>
      </ul>
    </nav>
  );
}

export function RenameForm({ list, onDone }: { list: TodoList; onDone: () => void }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const save = (name: string) => {
    if (!name || name === list.name) return onDone();
    startTransition(async () => {
      const r = await renameList(list.id, name);
      if (r.error) toast(t(r.error), "error");
      onDone();
    });
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(String(new FormData(e.currentTarget).get("name") ?? "").trim());
      }}
    >
      <input
        name="name"
        autoFocus
        dir="auto"
        maxLength={60}
        defaultValue={list.name}
        disabled={pending}
        aria-label={t("todos.renameList")}
        onBlur={(e) => save(e.currentTarget.value.trim())}
        onKeyDown={(e) => e.key === "Escape" && onDone()}
        className="h-9 w-full max-w-sm rounded-lg border border-brand-500 bg-surface px-3 text-xl font-semibold text-ink outline-none ring-3 ring-brand-100 auto-dir"
      />
    </form>
  );
}

/** Colour swatches + emoji for a custom list. Optimistic via `onStyle`. */
function ListStyleMenu({ list, onStyle }: { list: TodoList; onStyle: (s: { color?: ListColor; icon?: string | null }) => void }) {
  const t = useT();
  return (
    <Popover label={t("todos.style.button")} buttonClassName={iconButtonClasses} button={<Palette className="size-4" aria-hidden="true" />}>
      {() => (
        <div className="space-y-3 p-2">
          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-ink-subtle">{t("todos.style.color")}</legend>
            <div className="flex flex-wrap gap-2">
              {LIST_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={list.color === c}
                  aria-label={t(`habits.colors.${c}` as const)}
                  title={t(`habits.colors.${c}` as const)}
                  onClick={() => onStyle({ color: c })}
                  className={`size-7 rounded-full ${LIST_FILL[c]} ring-offset-2 ring-offset-surface transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${
                    list.color === c ? "ring-2 ring-ink" : ""
                  }`}
                />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-ink-subtle">{t("todos.style.icon")}</legend>
            <div className="grid grid-cols-7 gap-1">
              <button
                type="button"
                aria-pressed={!list.icon}
                aria-label={t("todos.style.noIcon")}
                title={t("todos.style.noIcon")}
                onClick={() => onStyle({ icon: null })}
                className={`grid h-8 place-items-center rounded-md border transition-colors ${
                  !list.icon ? "border-brand-500 bg-brand-50" : "border-line hover:bg-canvas"
                }`}
              >
                <ListGlyph list={{ color: list.color, icon: null }} />
              </button>
              {LIST_ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={list.icon === i}
                  onClick={() => onStyle({ icon: i })}
                  className={`grid h-8 place-items-center rounded-md border text-base transition-colors ${
                    list.icon === i ? "border-brand-500 bg-brand-50" : "border-line hover:bg-canvas"
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </Popover>
  );
}

export function ListActions({
  list,
  onRename,
  onDeleted,
  onStyle,
}: {
  list: TodoList;
  onRename: () => void;
  onDeleted: () => void;
  onStyle: (s: { color?: ListColor; icon?: string | null }) => void;
}) {
  const t = useT();
  return (
    <div className="flex shrink-0 items-center gap-1">
      <ListStyleMenu list={list} onStyle={onStyle} />
      <IconButton label={t("todos.renameList")} onClick={onRename}>
        <Pencil className="size-4" aria-hidden="true" />
      </IconButton>
      <ConfirmDialog
        title={t("todos.deleteList.title")}
        message={t("todos.deleteList.message", { name: list.name })}
        confirmLabel={t("common.delete")}
        successMessage={t("todos.deleteList.done")}
        onConfirm={async () => {
          const r = await deleteList(list.id);
          if (!r.error) onDeleted();
          return r;
        }}
        trigger={(open) => (
          <IconButton label={t("todos.deleteList.title")} onClick={open}>
            <Trash2 className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
    </div>
  );
}

