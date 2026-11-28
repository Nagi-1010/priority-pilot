"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Spinner } from "./Spinner";
import { toast } from "./Toast";

type ConfirmDialogProps = {
  /** Renders the trigger; call `open()` to show the dialog. */
  trigger: (open: () => void) => ReactNode;
  title: string;
  message: string;
  confirmLabel?: string;
  /** Toast shown after a successful confirm. */
  successMessage?: string;
  /** Resolves with an Arabic error message on failure. */
  onConfirm: () => Promise<{ error?: string }>;
};

/** Arabic "are you sure?" dialog for destructive actions. */
export function ConfirmDialog({
  trigger,
  title,
  message,
  confirmLabel = "حذف",
  successMessage,
  onConfirm,
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const close = () => {
    if (pending) return;
    setOpen(false);
    setError(undefined);
  };

  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog open={open} onClose={close} title={title} size="sm">
        <div className="space-y-4 px-5 py-4">
          <p className="text-sm leading-6 text-ink-muted">{message}</p>
          {error && <Alert tone="error">{error}</Alert>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-line bg-surface-muted px-5 py-3">
          <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
            إلغاء
          </Button>
          <Button
            size="sm"
            className="bg-danger-600 hover:bg-danger-700 active:bg-danger-700 dark:hover:bg-danger-500 dark:active:bg-danger-500 disabled:bg-danger-600/60"
            disabled={pending}
            aria-busy={pending}
            onClick={() =>
              startTransition(async () => {
                const res = await onConfirm();
                if (res.error) {
                  setError(res.error);
                } else {
                  setOpen(false);
                  setError(undefined);
                  if (successMessage) toast(successMessage);
                }
              })
            }
          >
            {pending && <Spinner />}
            {confirmLabel}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
