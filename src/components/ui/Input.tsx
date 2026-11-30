"use client";

import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  label: string;
  /** Validation message (translated here). */
  error?: Msg;
  hint?: string;
  /** Type left-to-right (email, password) while staying right-aligned in the RTL layout. */
  ltr?: boolean;
};

export function Input({ name, label, error, hint, ltr = false, id, className = "", ...props }: InputProps) {
  const inputId = id ?? name;
  const messageId = `${inputId}-message`;
  const t = useT();
  const message = error ? t(error) : hint;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        name={name}
        dir={ltr ? "ltr" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          "block h-11 w-full rounded-lg border bg-surface px-3.5 text-sm text-ink shadow-sm",
          "placeholder:text-ink-subtle transition-colors outline-none",
          "focus:border-brand-500 focus:ring-3 focus:ring-brand-100",
          ltr ? "rtl:text-right rtl:placeholder:text-right" : "",
          error
            ? "border-danger-600 focus:border-danger-600 focus:ring-danger-50"
            : "border-line hover:border-line-strong",
          className,
        ].join(" ")}
        {...props}
      />
      {message && (
        <p id={messageId} className={`text-xs ${error ? "text-danger-700" : "text-ink-subtle"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
