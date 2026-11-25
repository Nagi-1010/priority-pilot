import type { HTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-line bg-surface shadow-card transition-shadow duration-200 ${className}`}
      {...props}
    />
  );
}

type CardHeaderProps = {
  title: string;
  icon?: LucideIcon;
  description?: string;
  action?: ReactNode;
  id?: string;
};

/** Title row used by every dashboard panel: icon · title · optional action on the end side. */
export function CardHeader({ title, icon: Icon, description, action, id }: CardHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-canvas text-ink-muted">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 id={id} className="text-sm font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-xs leading-5 text-ink-subtle">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
