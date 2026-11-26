"use client";

import { useActionState, useMemo, startTransition, type FormEvent } from "react";
import { saveTask, type TaskFormState } from "@/app/dashboard/actions";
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
  const [state, formAction, pending] = useActionState(async (prev: TaskFormState, fd: FormData) => {
    const next = await saveTask(prev, fd);
    if (next.savedAt) {
      toast(task ? "حُفظت تعديلات المهمة" : "أُضيفت المهمة");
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

  // "تعتمد على": every other task, grouped by project.
  const dependencyGroups = useMemo(() => {
    const names = new Map(options.projects.map((p) => [p.id, p.name]));
    const groups = new Map<string, { label: string; tasks: TaskFormOptions["tasks"] }>();
    for (const t of options.tasks) {
      if (t.id === task?.id) continue;
      const key = t.project_id ?? "none";
      const label = (t.project_id && names.get(t.project_id)) || "بدون مشروع";
      if (!groups.has(key)) groups.set(key, { label, tasks: [] });
      groups.get(key)!.tasks.push(t);
    }
    return [...groups.values()];
  }, [options, task?.id]);

  const selectedDeps = new Set(task?.depends_on ?? []);

  return (
    <form onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className="space-y-5 px-5 py-5">
        {state.error && !clientErrors && <Alert tone="error">{state.error}</Alert>}
        {task && <input type="hidden" name="id" value={task.id} />}

        <Input
          name="title"
          label="عنوان المهمة"
          placeholder="مثال: مراجعة عقد المورّد"
          defaultValue={task?.title}
          error={errors.title}
          autoFocus
          maxLength={200}
        />

        <Textarea
          name="description"
          label="الوصف (اختياري)"
          placeholder="تفاصيل تساعد الفريق على فهم المطلوب"
          defaultValue={task?.description ?? ""}
          error={errors.description}
          maxLength={2000}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            name="projectId"
            label="المشروع"
            defaultValue={task ? (task.project_id ?? "") : (defaultProjectId ?? "")}
            error={errors.projectId}
          >
            <option value="">بدون مشروع</option>
            {options.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Input
            name="assigneeName"
            label="المسؤول"
            placeholder="مثال: محمد عبدالله"
            defaultValue={task?.assignee_name ?? ""}
            error={errors.assigneeName}
            maxLength={80}
          />
        </div>

        <SegmentedControl
          name="impact"
          label="الأثر"
          options={IMPACT_LABELS}
          defaultValue={task?.impact ?? 3}
          error={errors.impact}
          hint="ما حجم تأثير إنجاز هذه المهمة على هدف المشروع؟"
        />
        <SegmentedControl
          name="effort"
          label="الجهد"
          options={EFFORT_LABELS}
          defaultValue={task?.effort ?? 3}
          error={errors.effort}
          hint="كم تحتاج من وقت وموارد؟"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            name="dueDate"
            type="date"
            label="تاريخ الاستحقاق"
            defaultValue={task?.due_date ?? ""}
            error={errors.dueDate}
          />
          {task ? (
            <Select name="status" label="الحالة" defaultValue={task.status} error={errors.status}>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
          ) : (
            <input type="hidden" name="status" value="todo" />
          )}
        </div>

        <Switch
          name="blocksOthers"
          label="تعطّل مهام أخرى"
          description="فعّلها إذا كان تأخّر هذه المهمة يوقف عمل الآخرين."
          defaultChecked={task?.blocks_others}
        />

        <fieldset aria-describedby={errors.dependsOn ? "dependsOn-message" : undefined}>
          <legend className="mb-1.5 block text-sm font-medium text-ink">تعتمد على</legend>
          {dependencyGroups.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line-strong/80 bg-surface-muted px-3.5 py-3 text-xs text-ink-subtle">
              لا مهام أخرى بعد. أضف مهامًا لتربطها كتبعيات.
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
                  {g.tasks.map((t) => (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        name="dependsOn"
                        value={t.id}
                        defaultChecked={selectedDeps.has(t.id)}
                        className="size-4 rounded border-line-strong accent-brand-600"
                      />
                      <span className="truncate">{t.title}</span>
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
            {errors.dependsOn ?? "لا يمكن البدء بهذه المهمة قبل إنجاز المهام المحددة."}
          </p>
        </fieldset>
      </div>

      <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface-muted px-5 py-3">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={pending}>
          إلغاء
        </Button>
        <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {pending ? "جارٍ الحفظ…" : task ? "حفظ التعديلات" : "إضافة المهمة"}
        </Button>
      </footer>
    </form>
  );
}
