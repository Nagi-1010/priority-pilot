"use client";

import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/translate";
type SegmentedControlProps = {
  name: string;
  label: string;
  /** Labels for values 1…n. */
  options: readonly string[];
  defaultValue?: number;
  /** Validation message (translated here). */
  error?: Msg;
  hint?: string;
};

/** A 1…n scale as a row of radio buttons (arrow keys move between choices). */
export function SegmentedControl({ name, label, options, defaultValue, error, hint }: SegmentedControlProps) {
  const messageId = `${name}-message`;
  const t = useT();
  const message = error ? t(error) : hint;
  return (
    <fieldset aria-describedby={message ? messageId : undefined}>
      <legend className="mb-1.5 block text-sm font-medium text-ink">{label}</legend>
      <div
        className={`grid gap-1 rounded-lg border bg-surface-muted p-1 ${error ? "border-danger-600" : "border-line"}`}
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((text, i) => {
          const value = i + 1;
          return (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={value}
                defaultChecked={defaultValue === value}
                className="peer sr-only"
              />
              <span className="flex h-full flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-center text-ink-muted transition-colors hover:text-ink peer-checked:bg-surface peer-checked:text-brand-700 peer-checked:shadow-card peer-checked:ring-1 peer-checked:ring-brand-200 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300">
                <span className="tabular text-sm font-semibold">{value}</span>
                <span className="text-[10px] leading-tight sm:text-[11px]">{text}</span>
              </span>
            </label>
          );
        })}
      </div>
      {message && (
        <p id={messageId} className={`mt-1.5 text-xs ${error ? "text-danger-700" : "text-ink-subtle"}`}>
          {message}
        </p>
      )}
    </fieldset>
  );
}
