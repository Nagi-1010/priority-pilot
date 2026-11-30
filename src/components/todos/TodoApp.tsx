"use client";

import { useEffect, useEffectEvent, useOptimistic, useState, useTransition } from "react";
import {
  ArrowUpDown,
  Keyboard,
  CalendarDays,
  CalendarX,
  Check,
  ChevronDown,
  FolderInput,
  House,
  Lightbulb,
  ListChecks,
  Star,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
import {
  addStep,
  addTodo,
  deleteStep,
  deleteTodo,
  reorderTodos,
  setStepDone,
  styleList,
  updateTodo,
  type TodoPatch,
} from "@/app/[lang]/dashboard/todos/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";
import { addDays } from "@/lib/dashboard/dates";
import {
  DUE_GROUPS,
  dueGroup,
  isSmartList,
  listTodos,
  openCounts,
  SORTS,
  stepCounts,
  type ListColor,
  type SortKey,
  type Todo,
  type TodoList,
  type TodoStep,
} from "@/lib/todos/lists";
import { nextRepeatDates } from "@/lib/todos/recurrence";
import { moveCursor, shortcutFor } from "@/lib/todos/shortcuts";
import { IconButton } from "@/components/ui/IconButton";
import { QUICK_ADD_ID } from "./QuickAdd";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { ContextMenu } from "./ContextMenu";
import { ListGlyph, listText } from "./ListGlyph";
import { ListActions, ListNav, RenameForm, SMART } from "./ListNav";
import { ListOptions, useWhen } from "./pickers";
import { MenuItem, MenuSeparator, Popover } from "./Popover";
import { QuickAdd, type QuickAddOptions } from "./QuickAdd";
import { Suggestions } from "./Suggestions";
import { TodoDetail } from "./TodoDetail";
import { TodoRow } from "./TodoRow";
import { remindersChanged } from "./ReminderWatcher";
import { useReorder } from "./useReorder";
import { EnableNotifications } from "./EnableNotifications";
import { defaultSort, useSort } from "./useSort";

type TodoAction =
  | { type: "patch"; id: string; local: Partial<Todo> }
  | { type: "add"; todo: Todo }
  | { type: "remove"; id: string }
  | { type: "reorder"; ids: string[] };
type StepAction =
  | { type: "patch"; id: string; done: boolean }
  | { type: "add"; step: TodoStep }
  | { type: "remove"; id: string };

export type TodoOps = {
  patch: (id: string, patch: TodoPatch, local: Partial<Todo>) => void;
  toggleDone: (todo: Todo) => void;
  addStep: (todoId: string, title: string) => void;
  toggleStep: (step: TodoStep) => void;
  removeStep: (id: string) => void;
};

type Props = {
  today: string;
  lists: TodoList[];
  todos: Todo[];
  steps: TodoStep[];
  projects: { id: string; name: string }[];
  initialList: string;
  /** Open this to-do's panel first (a reminder link: ?todo=). */
  initialSelected?: string | null;
};

const isTmp = (id: string) => id.startsWith("tmp-");

export function TodoApp({ today, lists: serverLists, todos, steps, projects, initialList, initialSelected = null }: Props) {
  const t = useT();
  const w = useWhen(today);
  const [listKey, setListKey] = useState(initialList);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelected);
  const [completing, setCompleting] = useState<string[]>([]);
  const [showDone, setShowDone] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number; lists?: boolean } | null>(null);
  const [deleting, setDeleting] = useState<Todo | null>(null);
  /** The row the keyboard is on (↑ / ↓), apart from the one open in the panel. */
  const [cursorId, setCursorId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [, startTransition] = useTransition();

  const [items, applyTodo] = useOptimistic(todos, (state: Todo[], a: TodoAction) => {
    switch (a.type) {
      case "add":
        return [a.todo, ...state];
      case "remove":
        return state.filter((x) => x.id !== a.id);
      case "reorder": {
        const pos = new Map(a.ids.map((id, i) => [id, i + 1]));
        return state.map((x) => (pos.has(x.id) ? { ...x, position: pos.get(x.id)! } : x));
      }
      default:
        return state.map((x) => (x.id === a.id ? { ...x, ...a.local } : x));
    }
  });
  const [stepItems, applyStep] = useOptimistic(steps, (state: TodoStep[], a: StepAction) =>
    a.type === "add"
      ? [...state, a.step]
      : a.type === "remove"
        ? state.filter((s) => s.id !== a.id)
        : state.map((s) => (s.id === a.id ? { ...s, done: a.done } : s)),
  );
  const [lists, applyList] = useOptimistic(serverLists, (state: TodoList[], a: { id: string; style: Partial<TodoList> }) =>
    state.map((l) => (l.id === a.id ? { ...l, ...a.style } : l)),
  );

  const key = isSmartList(listKey) || lists.some((l) => l.id === listKey) ? listKey : "myday";
  const customList = lists.find((l) => l.id === key);
  const [sort, setSort] = useSort(key);
  const { open, done } = listTodos(items, key, today, sort, t.locale);
  const counts = openCounts(items, lists, today);
  const stepsByTodo = stepCounts(stepItems);
  const listById = new Map(lists.map((l) => [l.id, l]));
  const selected = items.find((x) => x.id === selectedId);
  const menuTodo = menu ? items.find((x) => x.id === menu.id) : undefined;
  const canDrag = sort === "manual" && key !== "planned" && key !== "completed";

  function selectList(k: string) {
    setListKey(k);
    setSuggesting(false);
    setRenaming(false);
    window.history.replaceState(null, "", `?list=${k}`);
  }

  function run(action: () => Promise<{ error?: Msg }>) {
    startTransition(async () => {
      const r = await action();
      if (r.error) toast(t(r.error), "error");
      // Reminder times may have changed (set, moved, done, deleted): re-arm the timers.
      else remindersChanged();
    });
  }

  const ops: TodoOps = {
    patch(id, patch, local) {
      if (isTmp(id)) return;
      run(async () => {
        applyTodo({ type: "patch", id, local });
        return updateTodo(id, patch);
      });
    },
    toggleDone(todo) {
      if (isTmp(todo.id)) return;
      if (todo.done) return ops.patch(todo.id, { done: false }, { done: false, done_at: null });
      if (completing.includes(todo.id)) return; // a second fast click
      // Let the strike-through play before the to-do moves to «المنجزة».
      setCompleting((c) => [...c, todo.id]);
      setTimeout(() => {
        ops.patch(todo.id, { done: true }, { done: true, done_at: new Date().toISOString() });
        setCompleting((c) => c.filter((x) => x !== todo.id));
        const next = nextRepeatDates(todo, today, items.some((x) => x.repeat_source_id === todo.id));
        if (next) toast(t("todos.repeat.nextCreated", { date: w.day(next.due_date) }));
      }, 380);
    },
    addStep(todoId, title) {
      run(async () => {
        applyStep({ type: "add", step: { id: `tmp-${Date.now()}`, todo_id: todoId, title, done: false, created_at: "" } });
        return addStep(todoId, title);
      });
    },
    toggleStep(step) {
      run(async () => {
        applyStep({ type: "patch", id: step.id, done: !step.done });
        return setStepDone(step.id, !step.done);
      });
    },
    removeStep(id) {
      run(async () => {
        applyStep({ type: "remove", id });
        return deleteStep(id);
      });
    },
  };

  function quickAdd(title: string, opts: QuickAddOptions) {
    run(async () => {
      applyTodo({
        type: "add",
        todo: {
          id: `tmp-${Date.now()}`,
          list_id: opts.listId,
          title,
          note: null,
          done: false,
          done_at: null,
          important: key === "important",
          my_day: key === "myday" ? today : null,
          due_date: opts.dueDate ?? null,
          start_date: opts.startDate ?? null,
          remind_at: opts.remindAt ?? null,
          repeat_unit: opts.repeat?.unit ?? null,
          repeat_every: opts.repeat?.every ?? 1,
          repeat_days: opts.repeat?.days ?? null,
          position: null,
          repeat_source_id: null,
          created_at: new Date().toISOString(),
        },
      });
      return addTodo(key, title, opts);
    });
  }

  function commitOrder(ids: string[]) {
    run(async () => {
      applyTodo({ type: "reorder", ids });
      return reorderTodos(ids.filter((id) => !isTmp(id)));
    });
  }

  function restyle(list: TodoList, style: { color?: ListColor; icon?: string | null }) {
    run(async () => {
      applyList({ id: list.id, style });
      return styleList(list.id, style);
    });
  }

  const { listRef, order, draggingId, handle } = useReorder(
    open.map((x) => x.id),
    commitOrder,
  );
  const ordered = canDrag ? order.map((id) => open.find((x) => x.id === id)!).filter(Boolean) : open;

  // ── Keyboard (event.code, so any layout works; never while typing) ──
  const plannedOrder = DUE_GROUPS.flatMap((g) => open.filter((x) => dueGroup(x.due_date!, today) === g));
  const visibleIds = [
    ...(key === "planned" ? plannedOrder : ordered),
    ...(key === "completed" || showDone ? done : []),
  ]
    .map((x) => x.id)
    .filter((id) => !isTmp(id));

  const onShortcut = useEffectEvent((e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null;
    const editable = !!el?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");
    const { code, shiftKey, ctrlKey, metaKey, altKey } = e;
    const action = shortcutFor({ code, shiftKey, ctrlKey, metaKey, altKey, editable });
    if (!action) return;
    // An open dialog or menu keeps its own keys.
    if (document.querySelector("dialog[open], [role=menu]")) return;
    const targetId = cursorId ?? selectedId;
    const target = items.find((x) => x.id === targetId);
    switch (action) {
      case "new":
        e.preventDefault();
        document.getElementById(QUICK_ADD_ID)?.focus();
        return;
      case "help":
        e.preventDefault();
        setHelpOpen(true);
        return;
      case "next":
      case "prev": {
        e.preventDefault();
        const id = moveCursor(visibleIds, targetId, action === "next" ? 1 : -1);
        setCursorId(id);
        if (selectedId && id) setSelectedId(id);
        if (id) document.querySelector(`[data-todo-id="${id}"]`)?.scrollIntoView({ block: "nearest" });
        return;
      }
      case "close":
        // The panel closes itself on Escape; here only the keyboard cursor is cleared.
        if (!selectedId) setCursorId(null);
        return;
    }
    // A focused button or link answers Enter itself.
    if (action === "open" && el?.closest("button, a")) return;
    if (!target) return;
    e.preventDefault();
    if (action === "open") setSelectedId(target.id);
    else if (action === "done") ops.toggleDone(target);
    else if (action === "star") ops.patch(target.id, { important: !target.important }, { important: !target.important });
    else if (action === "myday") {
      const on = target.my_day === today;
      ops.patch(target.id, { myDay: !on }, { my_day: on ? null : today });
    } else if (action === "delete") setDeleting(target);
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onShortcut(e);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const renderRow = (todo: Todo, draggable = false) => {
    const own = todo.list_id ? listById.get(todo.list_id) : undefined;
    const showList = key !== "tasks" && !customList;
    return (
      <TodoRow
        key={todo.id}
        todo={todo}
        today={today}
        striking={completing.includes(todo.id)}
        selected={selectedId === todo.id}
        cursor={cursorId === todo.id}
        list={
          showList
            ? own
              ? { name: own.name, glyph: <ListGlyph list={own} className="size-3" /> }
              : { name: t("todos.lists.tasks"), glyph: <House className="size-3" aria-hidden="true" /> }
            : undefined
        }
        showMyDay={key !== "myday" && todo.my_day === today}
        steps={stepsByTodo.get(todo.id)}
        drag={draggable && !todo.done ? handle(todo.id) : undefined}
        dragging={draggingId === todo.id}
        onToggle={() => ops.toggleDone(todo)}
        onStar={() => ops.patch(todo.id, { important: !todo.important }, { important: !todo.important })}
        onOpen={() => {
          if (isTmp(todo.id)) return;
          setSelectedId(todo.id);
          setCursorId(todo.id);
        }}
        onMenu={(x, y) => !isTmp(todo.id) && setMenu({ id: todo.id, x, y })}
      />
    );
  };

  const smart = SMART.find((s) => s.key === key);
  const title = customList ? customList.name : t(smart!.label);
  const empty = open.length === 0 && done.length === 0;

  return (
    <div
      className={`grid grid-cols-1 items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 ${
        selected ? "xl:grid-cols-[13rem_minmax(0,1fr)_22rem] xl:gap-6" : ""
      }`}
    >
      <ListNav lists={lists} current={key} counts={counts} onSelect={selectList} />

      <section className="min-w-0 space-y-5">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {customList && renaming ? (
              <RenameForm list={customList} onDone={() => setRenaming(false)} />
            ) : (
              <h1
                className={`flex min-w-0 items-center gap-2 text-xl font-semibold tracking-tight ${
                  customList ? listText(customList.color) : "text-ink"
                }`}
              >
                {customList ? (
                  <ListGlyph list={customList} className="size-5" />
                ) : (
                  smart && <smart.icon className={`size-5 shrink-0 ${smart.tone}`} aria-hidden="true" />
                )}
                <span className="truncate auto-dir" dir="auto">
                  {title}
                </span>
              </h1>
            )}
            {key === "myday" && <p className="mt-1 text-sm text-ink-muted">{t.date(today, "long")}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <EnableNotifications compact />
            {key === "myday" && (
              <button
                type="button"
                aria-pressed={suggesting}
                onClick={() => setSuggesting((s) => !s)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                  suggesting ? "bg-brand-50 text-brand-700" : "text-ink-muted hover:bg-canvas hover:text-ink"
                }`}
              >
                <Lightbulb className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t("todos.suggestions.button")}</span>
              </button>
            )}
            {key !== "planned" && key !== "completed" && <SortMenu value={sort} onChange={setSort} />}
            {/* Phones have no keyboard shortcuts to show. */}
            <span className="hidden md:contents">
              <IconButton label={`${t("todos.shortcuts.title")} (?)`} onClick={() => setHelpOpen(true)}>
                <Keyboard className="size-4" aria-hidden="true" />
              </IconButton>
            </span>
            {customList && !renaming && (
              <ListActions
                list={customList}
                onRename={() => setRenaming(true)}
                onDeleted={() => selectList("myday")}
                onStyle={(s) => restyle(customList, s)}
              />
            )}
          </div>
        </header>

        {sort !== defaultSort(key) && key !== "planned" && (
          <button
            type="button"
            onClick={() => setSort(defaultSort(key))}
            className="-mt-2 inline-flex h-7 items-center gap-1.5 rounded-full bg-surface-muted px-3 text-xs text-ink-muted ring-1 ring-line hover:text-ink"
          >
            <ArrowUpDown className="size-3" aria-hidden="true" />
            {t("todos.sort.by", { sort: t(`todos.sort.${sort}` as const) })}
            <X className="size-3" aria-label={t("todos.when.remove")} />
          </button>
        )}

        {key === "myday" && suggesting && (
          <Suggestions
            todos={items}
            today={today}
            onClose={() => setSuggesting(false)}
            onAdd={(todo) => ops.patch(todo.id, { myDay: true }, { my_day: today })}
          />
        )}

        {key !== "completed" && (
          <QuickAdd
            key={key}
            today={today}
            lists={lists}
            defaultListId={customList?.id ?? null}
            defaultDue={key === "planned" ? today : null}
            onAdd={quickAdd}
          />
        )}

        {empty ? (
          <EmptyState
            icon={smart?.icon ?? ListChecks}
            title={t(`todos.empty.${isSmartList(key) ? key : "custom"}.title` as const)}
            description={t(`todos.empty.${isSmartList(key) ? key : "custom"}.description` as const)}
            compact
          />
        ) : key === "planned" ? (
          <div className="space-y-5">
            {DUE_GROUPS.map((g) => {
              const group = open.filter((x) => dueGroup(x.due_date!, today) === g);
              if (!group.length) return null;
              return (
                <div key={g} className="space-y-2">
                  <h2 className={`text-xs font-semibold ${g === "overdue" ? "text-danger-700" : "text-ink-muted"}`}>
                    {t(`todos.dueGroups.${g}` as const)} <span className="tabular">({group.length})</span>
                  </h2>
                  <ul className="space-y-1.5">{group.map((x) => renderRow(x))}</ul>
                </div>
              );
            })}
          </div>
        ) : (
          open.length > 0 && (
            <ul ref={listRef} className="space-y-1.5">
              {ordered.map((x) => renderRow(x, canDrag))}
            </ul>
          )
        )}

        {done.length > 0 &&
          (key === "completed" ? (
            <ul className="space-y-1.5">{done.map((x) => renderRow(x))}</ul>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowDone((s) => !s)}
                aria-expanded={showDone}
                className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-sm font-medium text-ink-muted hover:text-ink"
              >
                <ChevronDown
                  className={`size-4 transition-transform ${showDone ? "" : "ltr:-rotate-90 rtl:rotate-90"}`}
                  aria-hidden="true"
                />
                {t("todos.completed")} <span className="tabular">({done.length})</span>
              </button>
              {showDone && <ul className="space-y-1.5">{done.map((x) => renderRow(x))}</ul>}
            </div>
          ))}
      </section>

      {menu && menuTodo && (
        <ContextMenu x={menu.x} y={menu.y} label={menuTodo.title} onClose={() => setMenu(null)}>
          {menu.lists ? (
            <ListOptions
              lists={lists}
              value={menuTodo.list_id}
              onPick={(id) => {
                setMenu(null);
                ops.patch(menuTodo.id, { listId: id }, { list_id: id });
              }}
            />
          ) : (
            <RowMenu
              todo={menuTodo}
              today={today}
              close={() => setMenu(null)}
              onPatch={(patch, local) => ops.patch(menuTodo.id, patch, local)}
              onLists={() => setMenu({ ...menu, lists: true })}
              onDelete={() => setDeleting(menuTodo)}
            />
          )}
        </ContextMenu>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={t("todos.delete.title")}
        message={t("todos.delete.message", { title: deleting?.title ?? "" })}
        confirmLabel={t("common.delete")}
        successMessage={t("todos.delete.done")}
        onConfirm={async () => {
          if (!deleting) return {};
          const id = deleting.id;
          const r = await deleteTodo(id);
          if (!r.error) {
            setDeleting(null);
            if (selectedId === id) setSelectedId(null);
          }
          return r;
        }}
      />

      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      {selected && (
        <TodoDetail
          key={selected.id}
          todo={selected}
          steps={stepItems.filter((s) => s.todo_id === selected.id)}
          lists={lists}
          projects={projects}
          today={today}
          ops={ops}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

// ── Row menu (right click / long press) ─────────────────────────────────────

function RowMenu({
  todo,
  today,
  close,
  onPatch,
  onLists,
  onDelete,
}: {
  todo: Todo;
  today: string;
  close: () => void;
  onPatch: (patch: TodoPatch, local: Partial<Todo>) => void;
  onLists: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  const inMyDay = todo.my_day === today;
  const act = (patch: TodoPatch, local: Partial<Todo>) => {
    close();
    onPatch(patch, local);
  };
  const tomorrow = addDays(today, 1);
  const icon = (I: typeof Sun) => <I className="size-4" aria-hidden="true" />;
  return (
    <>
      <MenuItem icon={icon(Sun)} onClick={() => act({ myDay: !inMyDay }, { my_day: inMyDay ? null : today })}>
        {t(inMyDay ? "todos.removeFromMyDay" : "todos.addToMyDay")}
      </MenuItem>
      <MenuItem icon={icon(Star)} onClick={() => act({ important: !todo.important }, { important: !todo.important })}>
        {t(todo.important ? "todos.unstar" : "todos.star")}
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        icon={icon(CalendarDays)}
        hint={todo.due_date === today ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : undefined}
        onClick={() => act({ dueDate: today }, { due_date: today })}
      >
        {t("todos.menu.dueToday")}
      </MenuItem>
      <MenuItem
        icon={icon(CalendarDays)}
        hint={todo.due_date === tomorrow ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : undefined}
        onClick={() => act({ dueDate: tomorrow }, { due_date: tomorrow })}
      >
        {t("todos.menu.dueTomorrow")}
      </MenuItem>
      {todo.due_date && (
        <MenuItem icon={icon(CalendarX)} onClick={() => act({ dueDate: null }, { due_date: null })}>
          {t("todos.menu.removeDue")}
        </MenuItem>
      )}
      <MenuSeparator />
      <MenuItem icon={icon(FolderInput)} onClick={onLists}>
        {t("todos.menu.moveToList")}
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        danger
        icon={icon(Trash2)}
        onClick={() => {
          close();
          onDelete();
        }}
      >
        {t("todos.delete.title")}
      </MenuItem>
    </>
  );
}

// ── Sort ────────────────────────────────────────────────────────────────────

function SortMenu({ value, onChange }: { value: SortKey; onChange: (s: SortKey) => void }) {
  const t = useT();
  return (
    <Popover
      label={t("todos.sort.label")}
      buttonClassName="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
      button={
        <>
          <ArrowUpDown className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("todos.sort.label")}</span>
        </>
      }
    >
      {(close) =>
        SORTS.map((s) => (
          <MenuItem
            key={s}
            hint={value === s ? <Check className="size-4 text-brand-700" aria-hidden="true" /> : undefined}
            onClick={() => {
              onChange(s);
              close();
            }}
          >
            {t(`todos.sort.${s}` as const)}
          </MenuItem>
        ))
      }
    </Popover>
  );
}
