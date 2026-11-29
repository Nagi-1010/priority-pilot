"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, FolderInput, List, Plus, Sun, Trash2, X } from "lucide-react";
import { useT } from "@/i18n/client";
import { deleteTodo, moveTodoToProject } from "@/app/[lang]/dashboard/todos/actions";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import type { Msg } from "@/i18n/translate";
import { EFFORT_LABELS, IMPACT_LABELS } from "@/lib/tasks/validation";
import type { Todo, TodoList, TodoStep } from "@/lib/todos/lists";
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

const rowClasses = "flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5";

/** To Do–style detail: title, steps, «يومي», due date, list, note, «انقلها إلى مشروع», delete. */
export function TodoDetail({ todo, steps, lists, projects, today, ops, onClose }: Props) {
  const t = useT();
  const stepRef = useRef<HTMLInputElement>(null);
  const [moving, setMoving] = useState(false);
  const inMyDay = todo.my_day === today;

  return (
    <Dialog open onClose={onClose} title={t("todos.detailTitle")} size="md">
      <div className="space-y-4 px-5 py-5">
        <div className="flex items-center gap-3">
          <TodoCheck done={todo.done} onToggle={() => ops.toggleDone(todo)} label={todo.title} />
          <input
            defaultValue={todo.title}
            dir="auto"
            maxLength={200}
            aria-label={t("todos.fields.title")}
            onBlur={(e) => {
              const v = e.currentTarget.value.trim();
              if (v && v !== todo.title) ops.patch(todo.id, { title: v }, { title: v });
              else e.currentTarget.value = todo.title;
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={`min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 text-base font-semibold outline-none auto-dir focus:bg-surface-muted ${
              todo.done ? "text-ink-subtle line-through" : "text-ink"
            }`}
          />
          <StarButton on={todo.important} onClick={() => ops.patch(todo.id, { important: !todo.important }, { important: !todo.important })} />
        </div>

        {/* Steps */}
        <div className="space-y-1">
          {steps.map((s) => (
            <div key={s.id} className="group flex items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-surface-muted">
              <TodoCheck done={s.done} onToggle={() => !s.id.startsWith("tmp-") && ops.toggleStep(s)} label={s.title} />
              <span
                dir="auto"
                className={`min-w-0 flex-1 text-sm auto-dir ${s.done ? "text-ink-subtle line-through" : "text-ink"}`}
              >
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

        {/* My Day */}
        <button
          type="button"
          onClick={() => ops.patch(todo.id, { myDay: !inMyDay }, { my_day: inMyDay ? null : today })}
          aria-pressed={inMyDay}
          className={`${rowClasses} w-full text-start text-sm transition-colors hover:border-line-strong ${
            inMyDay ? "text-brand-700" : "text-ink-muted"
          }`}
        >
          <Sun className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{t(inMyDay ? "todos.inMyDay" : "todos.addToMyDay")}</span>
          {inMyDay && <X className="size-4" aria-label={t("todos.removeFromMyDay")} />}
        </button>

        {/* Due date */}
        <label className={`${rowClasses} text-sm text-ink-muted`}>
          <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{t("todos.fields.due")}</span>
          <input
            type="date"
            value={todo.due_date ?? ""}
            onChange={(e) => {
              const v = e.currentTarget.value || null;
              ops.patch(todo.id, { dueDate: v }, { due_date: v });
            }}
            className="tabular rounded-md bg-transparent text-sm text-ink outline-none"
          />
        </label>

        {/* List */}
        <label className={`${rowClasses} text-sm text-ink-muted`}>
          <List className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{t("todos.fields.list")}</span>
          <select
            value={todo.list_id ?? ""}
            onChange={(e) => {
              const v = e.currentTarget.value || null;
              ops.patch(todo.id, { listId: v }, { list_id: v });
            }}
            className="max-w-44 truncate rounded-md bg-transparent text-sm text-ink outline-none"
          >
            <option value="">{t("todos.lists.tasks")}</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>

        {/* Note */}
        <textarea
          defaultValue={todo.note ?? ""}
          dir="auto"
          rows={3}
          maxLength={2000}
          placeholder={t("todos.fields.note")}
          aria-label={t("todos.fields.note")}
          onBlur={(e) => {
            const v = e.currentTarget.value.trim();
            if (v !== (todo.note ?? "")) ops.patch(todo.id, { note: v }, { note: v || null });
          }}
          className="block w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink-subtle auto-dir focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
        />

        {moving && <MoveToProject todo={todo} projects={projects} onCancel={() => setMoving(false)} />}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-line bg-surface-muted px-5 py-3">
        {!moving ? (
          <Button variant="secondary" size="sm" onClick={() => setMoving(true)}>
            <FolderInput className="size-4" aria-hidden="true" />
            {t("todos.move.button")}
          </Button>
        ) : (
          <span />
        )}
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
            <IconButton label={t("todos.delete.title")} onClick={open} className="hover:text-danger-700">
              <Trash2 className="size-4" aria-hidden="true" />
            </IconButton>
          )}
        />
      </footer>
    </Dialog>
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
      <p className="rounded-lg border border-line bg-surface-muted px-3.5 py-3 text-sm text-ink-muted">
        {t("todos.move.noProjects")}{" "}
        <Link href="/dashboard/projects" className="font-medium text-brand-700 underline">
          {t("nav.projects")}
        </Link>
      </p>
    );
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-brand-200 bg-brand-50/40 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const r = await moveTodoToProject(
            todo.id,
            String(fd.get("project") ?? ""),
            Number(fd.get("impact")),
            Number(fd.get("effort")),
          );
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
