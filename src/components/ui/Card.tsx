import type { HTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Classes for a card surface; `interactive` adds the hover lift (use it on cards that are links). */
export function cardClasses(interactive = false) {
  return `rounded-xl border border-line bg-surface shadow-card ${interactive ? "group lift" : ""}`;
}

export function Card({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`${cardClasses()} ${className}`} {...props} />;
}

type CardHeaderProps = {
  title: string;
  icon?: LucideIcon;
  /** Only when the panel can't be understood without it (see the "less text" rule). */
  description?: string;
  action?: ReactNode;
  id?: string;
};

/** Title row used by every panel: icon · title · optional action on the end side. */
export function CardHeader({ title, icon: Icon, description, action, id }: CardHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && <Icon className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />}
        <div className="min-w-0">
          <h2 id={id} className="text-[15px] font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-xs leading-5 text-ink-subtle">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
