"use client";

import { useT } from "@/i18n/client";
import { useActionState, useState, startTransition, type FormEvent, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteProject, saveProject, type ProjectFormState } from "@/app/[lang]/dashboard/actions";
import { useClientValidation } from "@/components/auth/useClientValidation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import { toast } from "@/components/ui/Toast";
import type { DashboardProject } from "@/lib/dashboard/types";
import { readProjectForm, validateProject } from "@/lib/tasks/validation";

const initialState: ProjectFormState = {};

function ProjectForm({ project, onDone }: { project?: DashboardProject; onDone: () => void }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(async (prev: ProjectFormState, fd: FormData) => {
    const next = await saveProject(prev, fd);
    if (next.savedAt) {
      toast(project ? t("toasts.projectUpdated") : t("toasts.projectCreated"));
      onDone();
    }
    return next;
  }, initialState);
  const { clientErrors, onSubmit: validate, onInput } = useClientValidation((fd) =>
    validateProject(readProjectForm(fd)),
  );
  const errors = clientErrors ?? state.fieldErrors ?? {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    validate(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className="space-y-5 px-5 py-5">
        {state.error && !clientErrors && <Alert tone="error">{t(state.error)}</Alert>}
        {project && <input type="hidden" name="id" value={project.id} />}
        <Input
          name="name"
          label={t("projects.fields.name")}
          placeholder={t("projects.fields.namePlaceholder")}
          defaultValue={project?.name}
          error={errors.name}
          autoFocus
          maxLength={120}
        />
        <Textarea
          name="goal"
          label={t("projects.fields.goal")}
          placeholder={t("projects.fields.goalPlaceholder")}
          defaultValue={project?.goal ?? ""}
          error={errors.goal}
          maxLength={500}
        />
        <Input
          name="deliveryDate"
          type="date"
          label={t("projects.fields.deliveryDate")}
          defaultValue={project?.delivery_date ?? ""}
          error={errors.deliveryDate}
        />
      </div>
      <footer className="flex justify-end gap-2 border-t border-line bg-surface-muted px-5 py-3">
        <Button variant="secondary" size="sm" onClick={onDone} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
          {pending && <Spinner />}
          {pending ? t("common.saving") : project ? t("common.saveChanges") : t("projects.create")}
        </Button>
      </footer>
    </form>
  );
}

function ProjectDialog({
  project,
  trigger,
}: {
  project?: DashboardProject;
  trigger: (open: () => void) => ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog open={open} onClose={close} title={project ? t("projects.edit") : t("projects.new")} size="sm">
        <ProjectForm project={project} onDone={close} />
      </Dialog>
    </>
  );
}

export function NewProjectButton({ variant = "primary" }: { variant?: "primary" | "secondary" }) {
  const t = useT();
  return (
    <ProjectDialog
      trigger={(open) => (
        <Button size="sm" variant={variant} onClick={open} className={variant === "primary" ? "shadow-brand" : ""}>
          <Plus className="size-4" aria-hidden="true" />
          {t("projects.new")}
        </Button>
      )}
    />
  );
}

export function ProjectCardButtons({ project, taskCount }: { project: DashboardProject; taskCount: number }) {
  const t = useT();
  return (
    <div className="flex items-center gap-0.5">
      <ProjectDialog
        project={project}
        trigger={(open) => (
          <IconButton label={t("projects.edit")} onClick={open} className="size-8">
            <Pencil className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
      <ConfirmDialog
        title={t("projects.deleteConfirm.title")}
        message={
          taskCount > 0
            ? t("projects.deleteConfirm.withTasks", { name: project.name, count: taskCount })
            : t("projects.deleteConfirm.message", { name: project.name })
        }
        confirmLabel={t("projects.delete")}
        successMessage={t("toasts.projectDeleted")}
        onConfirm={() => deleteProject(project.id)}
        trigger={(open) => (
          <IconButton label={t("projects.delete")} onClick={open} className="size-8 hover:bg-danger-50 hover:text-danger-700">
            <Trash2 className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      />
    </div>
  );
}
