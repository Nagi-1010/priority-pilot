import type { TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
};

export function Textarea({ name, label, error, hint, id, className = "", rows = 3, ...props }: TextareaProps) {
  const inputId = id ?? name;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={inputId}
        name={name}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={[
          "block w-full resize-y rounded-lg border bg-surface px-3.5 py-2.5 text-sm leading-6 text-ink shadow-sm",
          "placeholder:text-ink-subtle transition-colors outline-none",
          "focus:border-brand-500 focus:ring-3 focus:ring-brand-100",
          error ? "border-danger-600 focus:border-danger-600 focus:ring-danger-50" : "border-line hover:border-line-strong",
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
