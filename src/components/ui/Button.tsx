import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-on-brand shadow-sm hover:bg-brand-700 active:bg-brand-800 dark:hover:bg-brand-500 dark:active:bg-brand-600 disabled:bg-brand-500/60",
  secondary:
    "border border-line bg-surface text-ink shadow-sm hover:bg-surface-muted hover:border-line-strong disabled:text-ink-subtle",
  ghost: "text-ink-muted hover:bg-canvas hover:text-ink disabled:text-ink-subtle",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 rounded-lg px-3 text-sm",
  md: "h-10 rounded-lg px-4 text-sm",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
};

/** Shared classes so a `<Link>` can look exactly like a button. */
export function buttonClasses(variant: Variant = "primary", fullWidth = false, size: Size = "md") {
  return [
    "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap",
    "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-200 focus-visible:ring-offset-1",
    "disabled:cursor-not-allowed",
    SIZES[size],
    VARIANTS[variant],
    fullWidth ? "w-full" : "",
  ].join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`${buttonClasses(variant, fullWidth, size)} ${className}`} {...props} />
  );
}
