"use client";

import { useState, type FormEvent } from "react";
import { hasErrors, type FieldErrors } from "@/lib/auth/validation";

/**
 * Runs the shared validator before the form is sent to the server action.
 * Invalid → blocks the submit, shows Arabic errors and focuses the first bad field.
 */
export function useClientValidation<Field extends string>(
  validate: (formData: FormData) => FieldErrors<Field>,
) {
  const [errors, setErrors] = useState<FieldErrors<Field> | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const nextErrors = validate(new FormData(form));

    if (hasErrors(nextErrors)) {
      event.preventDefault();
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      form.querySelector<HTMLInputElement>(`[name="${firstField}"]`)?.focus();
      return;
    }
    setErrors(null);
  }

  /** Clears a field's error as soon as the user edits it. */
  function onInput(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name as Field;
    setErrors((prev) => {
      if (!prev?.[name]) return prev;
      const rest = { ...prev };
      delete rest[name];
      return rest;
    });
  }

  return { clientErrors: errors, onSubmit, onInput };
}
