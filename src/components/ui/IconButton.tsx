import type { ButtonHTMLAttributes } from "react";

export const iconButtonClasses =
  "relative inline-grid size-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand-200";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string };

/** Square icon-only button. `label` becomes the accessible name and tooltip. */
export function IconButton({ label, className = "", type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`${iconButtonClasses} ${className}`}
      {...props}
    />
  );
}
