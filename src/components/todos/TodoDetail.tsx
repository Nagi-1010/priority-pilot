"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarArrowUp,
  CalendarDays,
  FolderInput,
  List,
  Plus,
  Repeat as RepeatIcon,
  Sun,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/i18n/client";
import { deleteTodo, moveTodoToProject } from "@/app/[lang]/dashboard/todos/actions";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import type { Msg } from "@/i18n/translate";
import { todayISO } from "@/lib/dashboard/dates";
import { EFFORT_LABELS, IMPACT_LABELS } from "@/lib/tasks/validation";
import type { Todo, TodoList, TodoStep } from "@/lib/todos/lists";
import { repeatOf } from "@/lib/todos/recurrence";
import { ListGlyph } from "./ListGlyph";
import { DateOptions, ListOptions, ReminderOptions, RepeatOptions, useWhen } from "./pickers";
import { Popover } from "./Popover";
import type { TodoOps } from "./TodoApp";
import { StarButton, TodoCheck } from "./TodoRow";

type Props = {
  todo: Todo;
  steps: TodoStep[];
  lists: TodoList[];
  projects: { id: string; name: string }[];
  today: string;
  ops: TodoOps;
  onClose: () => void;
};

export const DETAIL_PANEL_ID = "todo-detail";

const cardClasses = "divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface";

/**
 * To Do–style detail panel: title, steps, «أضف إلى يومي», reminder, start, due, repeat, list,
 * note, «انقلها إلى مشروع», creation date and delete. At xl it sits beside the list; below xl it
 * slides in from the end edge (the left in Arabic), full screen on phones. Esc closes it.
 */
export function TodoDetail({ todo, steps, lists, projects, today, ops, onClose }: Props) {
  const t = useT();
  const w = useWhen(today);
  const stepRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [moving, setMoving] = useState(false);
  const inMyDay = todo.my_day === today;
  const repeat = repeatOf(todo);
  const list = lists.find((l) => l.id === todo.list_id);
  const patch = (p: Parameters<TodoOps["patch"]>[1], local: Partial<Todo>) => ops.patch(todo.id, p, local);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A menu inside the panel stops its own Escape; an open dialog (delete) handles it too.
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      {/* Backdrop when the panel covers the page (below xl). */}
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-40 hidden animate-fade-in bg-ink/30 sm:block xl:hidden" />
      <aside
        id={DETAIL_PANEL_ID}
        ref={panelRef}
        tabIndex={-1}
        aria-label={t("todos.detailTitle")}
        className="fixed inset-0 z-50 flex animate-panel-in flex-col bg-canvas outline-none sm:start-auto sm:w-[26rem] sm:border-s sm:border-line sm:shadow-popover xl:sticky xl:top-6 xl:z-auto xl:h-[calc(100dvh-8rem)] xl:w-auto xl:animate-fade-in xl:rounded-xl xl:border xl:shadow-card"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5 xl:rounded-t-xl">
          <h2 className="text-sm font-semibold text-ink-muted">{t("todos.detailTitle")}</h2>
          <IconButton label={t("todos.closePanel")} onClick={onClose} className="-me-2">
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {/* Title + steps */}
          <div className={cardClasses}>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <TodoCheck done={todo.done} onToggle={() => ops.toggleDone(todo)} label={todo.title} />
              <input
                key={todo.title}
                defaultValue={todo.title}
                dir="auto"
                maxLength={200}
                aria-label={t("todos.fields.title")}
                onBlur={(e) => {
                  const v = e.currentTarget.value.trim();
                  if (v && v !== todo.title) patch({ title: v }, { title: v });
                  else e.currentTarget.value = todo.title;
                }}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                className={`min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 text-base font-semibold outline-none auto-dir focus:bg-surface-muted ${
                  todo.done ? "text-ink-subtle line-through" : "text-ink"
                }`}
              />
              <StarButton on={todo.important} onClick={() => patch({ important: !todo.important }, { important: !todo.important })} />
            </div>
            <div className="space-y-0.5 px-3 py-2">
              {steps.map((s) => (
                <div key={s.id} className="group flex items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-surface-muted">
                  <TodoCheck done={s.done} onToggle={() => !s.id.startsWith("tmp-") && ops.toggleStep(s)} label={s.title} />
                  <span dir="auto" className={`min-w-0 flex-1 text-sm auto-dir ${s.done ? "text-ink-subtle line-through" : "text-ink"}`}>
                    {s.title}
                  </span>
                  <IconButton
                    label={t("todos.removeStep")}
                    className="size-7 opacity-60 group-hover:opacity-100"
                    onClick={() => !s.id.startsWith("tmp-") && ops.removeStep(s.id)}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </IconButton>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = stepRef.current?.value.trim();
                  if (!v) return;
                  ops.addStep(todo.id, v);
                  stepRef.current!.value = "";
                }}
                className="flex items-center gap-3 px-1 py-1.5"
              >
                <Plus className="size-5 shrink-0 text-brand-700" aria-hidden="true" />
                <input
                  ref={stepRef}
                  dir="auto"
                  maxLength={200}
                  autoComplete="off"
                  placeholder={t("todos.addStep")}
                  aria-label={t("todos.addStep")}
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-brand-700 auto-dir focus:placeholder:text-ink-subtle"
                />
              </form>
            </div>
          </div>

          {/* My Day */}
          <div className={cardClasses}>
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => patch({ myDay: !inMyDay }, { my_day: inMyDay ? null : today })}
                aria-pressed={inMyDay}
                className={`flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-start text-sm transition-colors hover:bg-surface-muted ${
                  inMyDay ? "font-medium text-brand-700" : "text-ink-muted"
                }`}
              >
                <Sun className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{t(inMyDay ? "todos.inMyDay" : "todos.addToMyDay")}</span>
              </button>
              {inMyDay && (
                <ClearButton label={t("todos.removeFromMyDay")} onClick={() => patch({ myDay: false }, { my_day: null })} />
              )}
            </div>
          </div>

          {/* Reminder, start, due, repeat */}
          <div className={cardClasses}>
            <ScheduleRow
              icon={Bell}
              label={t("todos.chips.remind")}
              value={todo.remind_at ? w.reminder(todo.remind_at) : null}
              onClear={() => patch({ remindAt: null }, { remind_at: null })}
            >
              {(close) => (
                <ReminderOptions
                  today={today}
                  value={todo.remind_at}
                  onPick={(v) => {
                    close();
                    patch({ remindAt: v }, { remind_at: v });
                  }}
                />
              )}
            </ScheduleRow>
            <ScheduleRow
              icon={CalendarArrowUp}
              label={t("todos.chips.start")}
              value={todo.start_date ? t("todos.when.startsOn", { date: w.day(todo.start_date) }) : null}
              onClear={() => patch({ startDate: null }, { start_date: null })}
            >
              {(close) => (
                <DateOptions
                  today={today}
                  value={todo.start_date}
                  onPick={(v) => {
                    close();
                    patch({ startDate: v }, { start_date: v });
                  }}
                />
              )}
            </ScheduleRow>
            <ScheduleRow
              icon={CalendarDays}
              label={t("todos.chips.due")}
              value={todo.due_date ? t("todos.when.dueOn", { date: w.day(todo.due_date) }) : null}
              danger={!todo.done && todo.due_date !== null && todo.due_date < today}
              onClear={() => patch({ dueDate: null }, { due_date: null })}
            >
              {(close) => (
                <DateOptions
                  today={today}
                  value={todo.due_date}
                  onPick={(v) => {
                    close();
                    patch({ dueDate: v }, { due_date: v });
                  }}
                />
              )}
            </ScheduleRow>
            <ScheduleRow
              icon={RepeatIcon}
              label={t("todos.chips.repeat")}
              value={repeat ? w.repeat(repeat) : null}
              onClear={() => patch({ repeat: null }, { repeat_unit: null, repeat_every: 1, repeat_days: null })}
            >
              {(close) => (
                <RepeatOptions
                  today={today}
                  anchor={todo.due_date ?? today}
                  value={repeat}
                  onPick={(r) => {
                    close();
                    patch(
                      { repeat: r },
                      r
                        ? { repeat_unit: r.unit, repeat_every: r.every, repeat_days: r.days, due_date: todo.due_date ?? today }
                        : { repeat_unit: null, repeat_every: 1, repeat_days: null },
                    );
                  }}
                />
              )}
            </ScheduleRow>
          </div>

          {/* List */}
          <div className={cardClasses}>
            <ScheduleRow
              icon={List}
              glyph={list ? <ListGlyph list={list} /> : undefined}
              label={t("todos.fields.list")}
              value={list?.name ?? t("todos.lists.tasks")}
            >
              {(close) => (
                <ListOptions
                  lists={lists}
                  value={todo.list_id}
                  onPick={(id) => {
                    close();
                    patch({ listId: id }, { list_id: id });
                  }}
                />
              )}
            </ScheduleRow>
          </div>

          {/* Note */}
          <textarea
            key={todo.note ?? ""}
            defaultValue={todo.note ?? ""}
            dir="auto"
            rows={4}
            maxLength={2000}
            placeholder={t("todos.fields.note")}
            aria-label={t("todos.fields.note")}
            onBlur={(e) => {
              const v = e.currentTarget.value.trim();
              if (v !== (todo.note ?? "")) patch({ note: v }, { note: v || null });
            }}
            className="block w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink-subtle auto-dir focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
          />

          {moving ? (
            <MoveToProject todo={todo} projects={projects} onCancel={() => setMoving(false)} />
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setMoving(true)}>
              <FolderInput className="size-4" aria-hidden="true" />
              {t("todos.move.button")}
            </Button>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2 xl:rounded-b-xl">
          <span className="text-xs text-ink-subtle">
            {t("todos.createdOn", { date: t.date(todayISO(new Date(todo.created_at)), "long") })}
          </span>
          <ConfirmDialog
            title={t("todos.delete.title")}
            message={t("todos.delete.message", { title: todo.title })}
            confirmLabel={t("common.delete")}
            successMessage={t("todos.delete.done")}
            onConfirm={async () => {
              const r = await deleteTodo(todo.id);
              if (!r.error) onClose();
              return r;
            }}
            trigger={(open) => (
              <IconButton label={t("todos.delete.title")} onClick={open} className="-me-2 hover:text-danger-700">
                <Trash2 className="size-4" aria-hidden="true" />
              </IconButton>
            )}
          />
        </footer>
      </aside>
    </>
  );
}

function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <IconButton label={label} onClick={onClick} className="me-1.5 size-8">
      <X className="size-4" aria-hidden="true" />
    </IconButton>
  );
}

/** A row that opens a picker; shows the value in brand colour (red when late) and an × to clear it. */
function ScheduleRow({
  icon: Icon,
  glyph,
  label,
  value,
  danger,
  onClear,
  children,
}: {
  icon: LucideIcon;
  glyph?: ReactNode;
  label: string;
  value: string | null;
  danger?: boolean;
  onClear?: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const t = useT();
  const tone = !value ? "text-ink-muted" : danger ? "font-medium text-danger-700" : "font-medium text-brand-700";
  return (
    <div className="flex items-center">
      <Popover
        className="relative min-w-0 flex-1"
        label={value ? `${label}: ${value}` : label}
        buttonClassName={`flex w-full min-w-0 items-center gap-3 px-3 py-3 text-start text-sm transition-colors hover:bg-surface-muted ${tone}`}
        button={
          <>
            {glyph ?? <Icon className="size-4 shrink-0" aria-hidden="true" />}
            <span className="min-w-0 flex-1 truncate auto-dir" dir="auto">
              {value ?? label}
            </span>
          </>
        }
      >
        {children}
      </Popover>
      {value && onClear && <ClearButton label={`${t("todos.when.remove")}: ${label}`} onClick={onClear} />}
    </div>
  );
}

/** «انقلها إلى مشروع»: pick the project, impact and effort → a full task that joins the ranking. */
function MoveToProject({
  todo,
  projects,
  onCancel,
}: {
  todo: Todo;
  projects: { id: string; name: string }[];
  onCancel: () => void;
}) {
  const t = useT();
  const [error, setError] = useState<Msg>();
  const [pending, startTransition] = useTransition();

  if (projects.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface-muted px-3.5 py-3 text-sm text-ink-muted">
        {t("todos.move.noProjects")}{" "}
        <Link href="/dashboard/projects" className="font-medium text-brand-700 underline">
          {t("nav.projects")}
        </Link>
      </p>
    );
  }

  return (
    <form
      className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const r = await moveTodoToProject(todo.id, String(fd.get("project") ?? ""), Number(fd.get("impact")), Number(fd.get("effort")));
          if (r.error) return setError(r.error);
          toast(t("todos.move.done"));
        });
      }}
    >
      <p className="text-sm font-medium text-ink">{t("todos.move.title")}</p>
      {error && <Alert tone="error">{t(error)}</Alert>}
      <Select name="project" label={t("todos.move.project")} defaultValue={projects[0].id}>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
      <SegmentedControl name="impact" label={t("tasks.fields.impact")} options={IMPACT_LABELS.map((k) => t(k))} defaultValue={3} />
      <SegmentedControl name="effort" label={t("tasks.fields.effort")} options={EFFORT_LABELS.map((k) => t(k))} defaultValue={2} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {t("todos.move.submit")}
        </Button>
      </div>
    </form>
  );
}
