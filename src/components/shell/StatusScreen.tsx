import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type StatusScreenProps = {
  icon: LucideIcon;
  /** Big muted label above the title, e.g. "404". */
  code?: string;
  title: string;
  description: string;
  tone?: "brand" | "danger";
  children?: ReactNode;
};

/** Centered full-message layout shared by the 404 and error pages. */
export function StatusScreen({ icon: Icon, code, title, description, tone = "brand", children }: StatusScreenProps) {
  const iconTone = tone === "danger" ? "text-danger-600" : "text-brand-600";
  const glow = tone === "danger" ? "bg-danger-50" : "bg-brand-100/60";
  return (
    <div className="mx-auto flex max-w-md animate-fade-in flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="relative">
        <div aria-hidden="true" className={`absolute -inset-6 rounded-full blur-2xl ${glow}`} />
        <span className={`relative grid size-16 place-items-center rounded-2xl border border-line bg-surface shadow-card ${iconTone}`}>
          <Icon className="size-7" aria-hidden="true" />
        </span>
      </div>
      {code && <p className="tabular mt-6 text-sm font-semibold tracking-widest text-ink-subtle">{code}</p>}
      <h1 className={`${code ? "mt-1" : "mt-6"} text-2xl font-semibold tracking-tight text-ink`}>{title}</h1>
      <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
      {children && <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  );
}
