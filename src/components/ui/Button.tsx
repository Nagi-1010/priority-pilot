import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white shadow-sm hover:bg-brand-700 disabled:bg-brand-500/60",
  secondary:
    "border border-line bg-surface text-ink shadow-sm hover:bg-canvas hover:border-line-strong disabled:text-ink-subtle",
  ghost: "text-ink-muted hover:bg-canvas hover:text-ink disabled:text-ink-subtle",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  fullWidth?: boolean;
};

export function buttonClasses(variant: Variant = "primary", fullWidth = false) {
  return [
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium",
    "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-200 focus-visible:ring-offset-1",
    "disabled:cursor-not-allowed",
    VARIANTS[variant],
    fullWidth ? "w-full" : "",
  ].join(" ");
}

export function Button({
  variant = "primary",
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`${buttonClasses(variant, fullWidth)} ${className}`} {...props} />
  );
}
