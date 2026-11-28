"use client";

import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
  name: string;
  /** Visible label; omit it for a compact filter (then pass aria-label). */
  label?: string;
  /** Validation message (translated here). */
  error?: Msg;
  size?: "sm" | "md";
};

export function Select({ name, label, error, id, size = "md", className = "", children, ...props }: SelectProps) {
  const inputId = id ?? name;
  const t = useT();
  const messageId = `${inputId}-message`;
  return (
    <div className={label ? "space-y-1.5" : ""}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={inputId}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className={[
            "block w-full appearance-none rounded-lg border bg-surface ps-3 pe-9 text-sm text-ink shadow-sm",
            "transition-colors outline-none focus:border-brand-500 focus:ring-3 focus:ring-brand-100",
            "disabled:cursor-not-allowed disabled:opacity-60",
            size === "sm" ? "h-9" : "h-11",
            error ? "border-danger-600" : "border-line hover:border-line-strong",
            className,
          ].join(" ")}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
      </div>
      {error && (
        <p id={messageId} className="text-xs text-danger-700">
          {t(error)}
        </p>
      )}
    </div>
  );
}
