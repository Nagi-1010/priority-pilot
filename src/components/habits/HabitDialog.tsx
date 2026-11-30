"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { useT } from "@/i18n/client";
import { deleteHabit, saveHabit, type HabitFormState } from "@/app/[lang]/dashboard/habits/actions";
import { useClientValidation } from "@/components/auth/useClientValidation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toast";
import { HABIT_COLORS, HABIT_ICONS, type Habit } from "@/lib/habits/stats";
import { readHabitForm, validateHabit } from "@/lib/habits/validation";
import { HABIT_SWATCH } from "./colors";

/** Sunday → Saturday (any week works: only the weekday name is shown). */
const WEEK = ["2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"];

function HabitForm({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(async (prev: HabitFormState, fd: FormData) => {
    const next = await saveHabit(prev, fd);
    if (next.savedAt) {
      toast(t(habit ? "habits.toasts.updated" : "habits.toasts.created"));
      onDone();
    }
    return next;
  }, {});
  const { clientErrors, onSubmit: validate, onInput } = useClientValidation((fd) => validateHabit(readHabitForm(fd)));
  const errors = clientErrors ?? state.fieldErrors ?? {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    validate(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  const days = habit?.days ?? [0, 1, 2, 3, 4, 5, 6];

  return (
    <form onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className="space-y-5 px-5 py-5">
        {state.error && !clientErrors && <Alert tone="error">{t(state.error)}</Alert>}
        {habit && <input type="hidden" name="id" value={habit.id} />}
        <Input
          name="name"
          label={t("habits.fields.name")}
          placeholder={t("habits.fields.namePlaceholder")}
          defaultValue={habit?.name}
          error={errors.name}
          maxLength={60}
          autoFocus
          dir="auto"
        />

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-ink">{t("habits.fields.icon")}</legend>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {HABIT_ICONS.map((icon) => (
              <label key={icon} className="cursor-pointer">
                <input type="radio" name="icon" value={icon} defaultChecked={(habit?.icon ?? HABIT_ICONS[0]) === icon} className="peer sr-only" />
                <span className="grid h-9 place-items-center rounded-lg border border-line text-lg transition-colors peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300 hover:bg-surface-muted">
                  {icon}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-ink">{t("habits.fields.color")}</legend>
          <div className="flex flex-wrap gap-2">
            {HABIT_COLORS.map((c) => (
              <label key={c} className="cursor-pointer" title={t(`habits.colors.${c}`)}>
                <input type="radio" name="color" value={c} defaultChecked={(habit?.color ?? "brand") === c} className="peer sr-only" />
                <span className="sr-only">{t(`habits.colors.${c}`)}</span>
                <span
                  aria-hidden="true"
                  className={`block size-7 rounded-full ring-offset-2 ring-offset-surface transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300 ${HABIT_SWATCH[c].on}`}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset aria-describedby={errors.days ? "days-message" : undefined}>
          <legend className="mb-1.5 block text-sm font-medium text-ink">{t("habits.fields.days")}</legend>
          <div className="grid grid-cols-7 gap-1">
            {WEEK.map((iso, d) => (
              <label key={d} className="cursor-pointer">
                <input type="checkbox" name="days" value={d} defaultChecked={days.includes(d)} className="peer sr-only" />
                <span className="grid h-9 place-items-center rounded-lg border border-line text-xs font-medium text-ink-muted transition-colors peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300">
                  {t.date(iso, "weekdayShort")}
                </span>
              </label>
            ))}
          </div>
          {errors.days && (
            <p id="days-message" className="mt-1.5 text-xs text-danger-700">
              {t(errors.days)}
            </p>
          )}
        </fieldset>

        <Input
          name="minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={600}
          label={t("habits.fields.minutes")}
          hint={t("habits.fields.minutesHint")}
          defaultValue={habit?.minutes ?? ""}
          error={errors.minutes}
        />
      </div>
      <footer className="flex items-center justify-between gap-2 border-t border-line bg-surface-muted px-5 py-3">
        {habit ? (
          <ConfirmDialog
            title={t("habits.delete.title")}
            message={t("habits.delete.message", { name: habit.name })}
            confirmLabel={t("common.delete")}
            successMessage={t("habits.delete.done")}
            onConfirm={async () => {
              const r = await deleteHabit(habit.id);
              if (!r.error) onDone();
              return r;
            }}
            trigger={(open) => (
              <IconButton label={t("habits.delete.title")} onClick={open} className="hover:text-danger-700">
                <Trash2 className="size-4" aria-hidden="true" />
              </IconButton>
            )}
          />
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={onDone} disabled={pending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
            {pending && <Spinner />}
            {pending ? t("common.saving") : habit ? t("common.saveChanges") : t("habits.create")}
          </Button>
        </div>
      </footer>
    </form>
  );
}

export function HabitDialog({ habit, trigger }: { habit?: Habit; trigger: (open: () => void) => ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog open={open} onClose={close} title={t(habit ? "habits.edit" : "habits.new")} size="sm">
        <HabitForm habit={habit} onDone={close} />
      </Dialog>
    </>
  );
}
