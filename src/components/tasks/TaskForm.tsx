"use client";

import { useT } from "@/i18n/client";
import { useActionState, useMemo, startTransition, type FormEvent } from "react";
import { saveTask, type TaskFormState } from "@/app/[lang]/dashboard/actions";
import { useClientValidation } from "@/components/auth/useClientValidation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import { toast } from "@/components/ui/Toast";
import type { TaskDetail, TaskFormOptions } from "@/lib/tasks/queries";
import {
  EFFORT_LABELS,
  IMPACT_LABELS,
  STATUS_LABELS,
  TASK_STATUSES,
  readTaskForm,
  validateTask,
} from "@/lib/tasks/validation";

type TaskFormProps = {
  options: TaskFormOptions;
  /** Present when editing. */
  task?: TaskDetail;
  /** Preselected project for a new task. */
  defaultProjectId?: string;
  onSaved: () => void;
  onCancel: () => void;
};

const initialState: TaskFormState = {};

export function TaskForm({ options, task, defaultProjectId, onSaved, onCancel }: TaskFormProps) {
  const t = useT();
  const [state, formAction, pending] = useActionState(async (prev: TaskFormState, fd: FormData) => {
    const next = await saveTask(prev, fd);
    if (next.savedAt) {
      toast(task ? t("toasts.taskUpdated") : t("toasts.taskAdded"));
      onSaved();
    }
    return next;
  }, initialState);

  const { clientErrors, onSubmit: validate, onInput } = useClientValidation((fd) => validateTask(readTaskForm(fd)));
  const errors = clientErrors ?? state.fieldErrors ?? {};

  // Submit manually so React doesn't reset the fields when the server returns an error.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    validate(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  // "Depends on": every other task, grouped by project.
  const noProject = t("tasks.filters.noProject");
  const dependencyGroups = useMemo(() => {
    const names = new Map(options.projects.map((p) => [p.id, p.name]));
    const groups = new Map<string, { label: string; tasks: TaskFormOptions["tasks"] }>();
    for (const other of options.tasks) {
      if (other.id === task?.id) continue;
      const key = other.project_id ?? "none";
      const label = (other.project_id && names.get(other.project_id)) || noProject;
      if (!groups.has(key)) groups.set(key, { label, tasks: [] });
      groups.get(key)!.tasks.push(other);
    }
    return [...groups.values()];
  }, [options, task?.id, noProject]);

  const selectedDeps = new Set(task?.depends_on ?? []);

  return (
    <form onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className="space-y-5 px-5 py-5">
        {state.error && !clientErrors && <Alert tone="error">{t(state.error)}</Alert>}
        {task && <input type="hidden" name="id" value={task.id} />}

        <Input
          name="title"
          label={t("tasks.fields.title")}
          placeholder={t("tasks.fields.titlePlaceholder")}
          defaultValue={task?.title}
          error={errors.title}
          autoFocus
          maxLength={200}
        />

        <Textarea
          name="description"
          label={t("tasks.fields.description")}
          placeholder={t("tasks.fields.descriptionPlaceholder")}
          defaultValue={task?.description ?? ""}
          error={errors.description}
          maxLength={2000}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {options.lockedProjectId ? (
            <>
              <input type="hidden" name="projectId" value={options.lockedProjectId} />
              <Select name="lockedProject" label={t("tasks.fields.project")} value={options.lockedProjectId} disabled>
                {options.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </>
          ) : (
            <Select
              name="projectId"
              label={t("tasks.fields.project")}
              defaultValue={task ? (task.project_id ?? "") : (defaultProjectId ?? "")}
              error={errors.projectId}
            >
              <option value="">{noProject}</option>
              {options.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
          <Input
            name="assigneeName"
            label={t("tasks.fields.assignee")}
            placeholder={t("tasks.fields.assigneePlaceholder")}
            defaultValue={task?.assignee_name ?? ""}
            error={errors.assigneeName}
            maxLength={80}
            list={options.assignees?.length ? "assignee-options" : undefined}
            autoComplete="off"
          />
          {options.assignees?.length ? (
            <datalist id="assignee-options">
              {options.assignees.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          ) : null}
        </div>

        <SegmentedControl
          name="impact"
          label={t("tasks.fields.impact")}
          options={IMPACT_LABELS.map((k) => t(k))}
          defaultValue={task?.impact ?? 3}
          error={errors.impact}
          hint={t("tasks.fields.impactHint")}
        />
        <SegmentedControl
          name="effort"
          label={t("tasks.fields.effort")}
          options={EFFORT_LABELS.map((k) => t(k))}
          defaultValue={task?.effort ?? 3}
          error={errors.effort}
          hint={t("tasks.fields.effortHint")}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            name="dueDate"
            type="date"
            label={t("tasks.fields.dueDate")}
            defaultValue={task?.due_date ?? ""}
            error={errors.dueDate}
          />
          {task ? (
            <Select name="status" label={t("tasks.fields.status")} defaultValue={task.status} error={errors.status}>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(STATUS_LABELS[s])}
                </option>
              ))}
            </Select>
          ) : (
            <input type="hidden" name="status" value="todo" />
          )}
        </div>

        <Switch
          name="blocksOthers"
          label={t("tasks.fields.blocksOthers")}
          description={t("tasks.fields.blocksOthersHint")}
          defaultChecked={task?.blocks_others}
        />

        <fieldset aria-describedby={errors.dependsOn ? "dependsOn-message" : undefined}>
          <legend className="mb-1.5 block text-sm font-medium text-ink">{t("tasks.fields.dependsOn")}</legend>
          {dependencyGroups.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line-strong/80 bg-surface-muted px-3.5 py-3 text-xs text-ink-subtle">
              {t("tasks.fields.noOtherTasks")}
            </p>
          ) : (
            <div
              className={`max-h-44 overflow-y-auto rounded-lg border bg-surface ${
                errors.dependsOn ? "border-danger-600" : "border-line"
              }`}
            >
              {dependencyGroups.map((g) => (
                <div key={g.label}>
                  <p className="sticky top-0 bg-surface-muted px-3.5 py-1.5 text-[11px] font-medium text-ink-subtle">
                    {g.label}
                  </p>
                  {g.tasks.map((other) => (
                    <label
                      key={other.id}
                      className="flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        name="dependsOn"
                        value={other.id}
                        defaultChecked={selectedDeps.has(other.id)}
                        className="size-4 rounded border-line-strong accent-brand-600"
                      />
                      <span className="truncate">{other.title}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}
          <p
            id="dependsOn-message"
            className={`mt-1.5 text-xs ${errors.dependsOn ? "text-danger-700" : "text-ink-subtle"}`}
          >
            {errors.dependsOn ? t(errors.dependsOn) : t("tasks.fields.dependsOnHint")}
          </p>
        </fieldset>
      </div>

      <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface-muted px-5 py-3">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {pending ? t("common.saving") : task ? t("common.saveChanges") : t("tasks.add")}
        </Button>
      </footer>
    </form>
  );
}
