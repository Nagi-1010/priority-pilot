import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type Tone = "brand" | "danger" | "critical" | "success";

const TONES: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-600 ring-brand-100",
  danger: "bg-danger-50 text-danger-600 ring-danger-200/60",
  critical: "bg-critical-50 text-critical-600 ring-critical-200/60",
  success: "bg-success-50 text-success-600 ring-success-200/60",
};

type KpiCardProps = {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  tone: Tone;
  /** Optional extra row under the hint (e.g. a progress bar). */
  footer?: ReactNode;
  /** Highlights the value in the tone color when it needs attention. */
  alert?: boolean;
};

export function KpiCard({ label, value, hint, icon: Icon, tone, footer, alert = false }: KpiCardProps) {
  return (
    <div className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-5">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <p className="text-xs leading-5 font-medium text-ink-muted sm:text-sm">{label}</p>
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ring-1 sm:size-9 ${TONES[tone]}`}>
          <Icon className="size-4 sm:size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p
        className={`tabular mt-2 text-2xl font-semibold tracking-tight sm:text-3xl ${
          alert ? (tone === "danger" ? "text-danger-600" : "text-critical-600") : "text-ink"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-ink-subtle">{hint}</p>
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
}
