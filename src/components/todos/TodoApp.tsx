"use client";

import { useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  House,
  List,
  ListChecks,
  NotebookText,
  Pencil,
  Plus,
  Star,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/i18n/client";
import type { MessageKey, Msg } from "@/i18n/translate";
import {
  addStep,
  addTodo,
  createList,
  deleteList,
  deleteStep,
  renameList,
  setStepDone,
  updateTodo,
  type TodoPatch,
} from "@/app/[lang]/dashboard/todos/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import {
  dueGroup,
  isSmartList,
  listTodos,
  openCounts,
  stepCounts,
  type DueGroup,
  type SmartList,
  type Todo,
  type TodoList,
  type TodoStep,
} from "@/lib/todos/lists";
import { TodoDetail } from "./TodoDetail";

const SMART: { key: SmartList; label: MessageKey; icon: LucideIcon }[] = [
  { key: "myday", label: "todos.lists.myday", icon: Sun },
  { key: "important", label: "todos.lists.important", icon: Star },
  { key: "planned", label: "todos.lists.planned", icon: CalendarDays },
  { key: "tasks", label: "todos.lists.tasks", icon: House },
];

const DUE_GROUPS: DueGroup[] = ["overdue", "today", "tomorrow", "later"];

type TodoAction =
  | { type: "patch"; id: string; local: Partial<Todo> }
  | { type: "add"; todo: Todo };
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
};

export function TodoApp({ today, lists, todos, steps, projects, initialList }: Props) {
  const t = useT();
  const [listKey, setListKey] = useState(initialList);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string[]>([]);
  const [showDone, setShowDone] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [, startTransition] = useTransition();

  const [items, applyTodo] = useOptimistic(todos, (state: Todo[], a: TodoAction) =>
    a.type === "add" ? [a.todo, ...state] : state.map((x) => (x.id === a.id ? { ...x, ...a.local } : x)),
  );
  const [stepItems, applyStep] = useOptimistic(steps, (state: TodoStep[], a: StepAction) =>
    a.type === "add"
      ? [...state, a.step]
      : a.type === "remove"
        ? state.filter((s) => s.id !== a.id)
        : state.map((s) => (s.id === a.id ? { ...s, done: a.done } : s)),
  );

  const key = isSmartList(listKey) || lists.some((l) => l.id === listKey) ? listKey : "myday";
  const customList = lists.find((l) => l.id === key);
  const { open, done } = listTodos(items, key, today);
  const counts = openCounts(items, lists, today);
  const stepsByTodo = stepCounts(stepItems);
  const listNames = new Map(lists.map((l) => [l.id, l.name]));
  const selected = items.find((x) => x.id === selectedId);

  function selectList(k: string) {
    setListKey(k);
    window.history.replaceState(null, "", `?list=${k}`);
  }

  function run(action: () => Promise<{ error?: Msg }>) {
    startTransition(async () => {
      const r = await action();
      if (r.error) toast(t(r.error), "error");
    });
  }

  const ops: TodoOps = {
    patch(id, patch, local) {
      run(async () => {
        applyTodo({ type: "patch", id, local });
        return updateTodo(id, patch);
      });
    },
    toggleDone(todo) {
      if (todo.done) return ops.patch(todo.id, { done: false }, { done: false, done_at: null });
      // Let the strike-through play before the to-do moves to «المنجزة».
      setCompleting((c) => [...c, todo.id]);
      setTimeout(() => {
        ops.patch(todo.id, { done: true }, { done: true, done_at: new Date().toISOString() });
        setCompleting((c) => c.filter((x) => x !== todo.id));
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

  function quickAdd(title: string) {
    run(async () => {
      applyTodo({
        type: "add",
        todo: {
          id: `tmp-${Date.now()}`,
          list_id: customList ? customList.id : null,
          title,
          note: null,
          done: false,
          done_at: null,
          important: key === "important",
          my_day: key === "myday" ? today : null,
          due_date: key === "planned" ? today : null,
          start_date: null,
          remind_at: null,
          repeat_unit: null,
          repeat_every: 1,
          repeat_days: null,
          position: null,
          created_at: new Date().toISOString(),
        },
      });
      return addTodo(key, title);
    });
  }

  const renderRow = (todo: Todo) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      today={today}
      striking={completing.includes(todo.id)}
      listName={key !== "tasks" && !customList ? (todo.list_id ? listNames.get(todo.list_id) : t("todos.lists.tasks")) : undefined}
      showMyDay={key !== "myday" && todo.my_day === today}
      steps={stepsByTodo.get(todo.id)}
      onToggle={() => ops.toggleDone(todo)}
      onStar={() => ops.patch(todo.id, { important: !todo.important }, { important: !todo.important })}
      onOpen={() => !todo.id.startsWith("tmp-") && setSelectedId(todo.id)}
    />
  );

  const smart = SMART.find((s) => s.key === key);
  const title = customList ? customList.name : t(smart!.label);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
      <ListNav
        lists={lists}
        current={key}
        counts={counts}
        onSelect={selectList}
      />

      <section className="min-w-0 space-y-5">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {customList && renaming ? (
              <RenameForm list={customList} onDone={() => setRenaming(false)} />
            ) : (
              <h1 className="truncate text-xl font-semibold tracking-tight text-ink auto-dir" dir="auto">
                {title}
              </h1>
            )}
            {key === "myday" && <p className="mt-1 text-sm text-ink-muted">{t.date(today, "long")}</p>}
          </div>
          {customList && !renaming && (
            <ListActions list={customList} onRename={() => setRenaming(true)} onDeleted={() => selectList("myday")} />
          )}
        </header>

        <QuickAdd onAdd={quickAdd} />

        {open.length === 0 && done.length === 0 ? (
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
                  <ul className="space-y-1.5">{group.map(renderRow)}</ul>
                </div>
              );
            })}
          </div>
        ) : (
          <ul className="space-y-1.5">{open.map(renderRow)}</ul>
        )}

        {done.length > 0 && (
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
            {showDone && <ul className="space-y-1.5">{done.map(renderRow)}</ul>}
          </div>
        )}
      </section>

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

// ── Row ─────────────────────────────────────────────────────────────────────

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

function TodoRow({
  todo,
  today,
  striking,
  listName,
  showMyDay,
  steps,
  onToggle,
  onStar,
  onOpen,
}: {
  todo: Todo;
  today: string;
  striking: boolean;
  listName?: string;
  showMyDay: boolean;
  steps?: { done: number; total: number };
  onToggle: () => void;
  onStar: () => void;
  onOpen: () => void;
}) {
  const t = useT();
  const done = todo.done || striking;
  const overdue = !todo.done && todo.due_date !== null && todo.due_date < today;
  const meta: ReactNode[] = [];
  if (listName) meta.push(<span key="l" className="truncate" dir="auto">{listName}</span>);
  if (showMyDay)
    meta.push(
      <span key="d" className="inline-flex items-center gap-1">
        <Sun className="size-3" aria-hidden="true" />
        {t("todos.lists.myday")}
      </span>,
    );
  if (steps?.total)
    meta.push(<span key="s" className="tabular">{t("todos.stepsOf", { done: steps.done, total: steps.total })}</span>);
  if (todo.due_date)
    meta.push(
      <span key="due" className={`inline-flex items-center gap-1 ${overdue ? "text-danger-700" : ""}`}>
        <CalendarDays className="size-3" aria-hidden="true" />
        {t(relativeDueLabel(todo.due_date, today))}
      </span>,
    );
  if (todo.note) meta.push(<NotebookText key="n" className="size-3" aria-label={t("todos.hasNote")} />);

  return (
    <li className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 shadow-card transition-colors hover:border-line-strong">
      <TodoCheck done={done} onToggle={onToggle} label={todo.title} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-start">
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
    </li>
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

// ── Quick add ───────────────────────────────────────────────────────────────

function QuickAdd({ onAdd }: { onAdd: (title: string) => void }) {
  const t = useT();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const title = ref.current?.value.trim();
        if (!title) return;
        onAdd(title);
        ref.current!.value = "";
      }}
      className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 shadow-card focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100"
    >
      <Plus className="size-5 shrink-0 text-brand-700" aria-hidden="true" />
      <input
        ref={ref}
        name="title"
        dir="auto"
        maxLength={200}
        autoComplete="off"
        placeholder={t("todos.addPlaceholder")}
        aria-label={t("todos.addPlaceholder")}
        className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle auto-dir focus-visible:outline-none"
      />
    </form>
  );
}

// ── Lists menu ──────────────────────────────────────────────────────────────

function ListNav({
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

  const item = (key: string, label: string, Icon: LucideIcon) => {
    const active = key === current;
    return (
      <li key={key} className="shrink-0">
        <button
          type="button"
          onClick={() => onSelect(key)}
          aria-current={active ? "page" : undefined}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
            active ? "bg-brand-50 font-medium text-brand-700" : "text-ink-muted hover:bg-surface-muted hover:text-ink"
          }`}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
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
        {SMART.map((s) => item(s.key, t(s.label), s.icon))}
        {lists.length > 0 && <li aria-hidden="true" className="mx-1 w-px shrink-0 bg-line lg:mx-3 lg:my-2 lg:h-px lg:w-auto" />}
        {lists.map((l) => item(l.id, l.name, List))}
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

function RenameForm({ list, onDone }: { list: TodoList; onDone: () => void }) {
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

function ListActions({ list, onRename, onDeleted }: { list: TodoList; onRename: () => void; onDeleted: () => void }) {
  const t = useT();
  return (
    <div className="flex shrink-0 items-center gap-1">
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
