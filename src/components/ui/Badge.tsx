import type { ReactNode } from "react";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "info"
  | "success"
  | "warning"
  | "danger";

const TONES: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: "bg-canvas text-ink-muted ring-line", dot: "bg-ink-subtle" },
  brand: { box: "bg-brand-50 text-brand-700 ring-brand-200", dot: "bg-brand-500" },
  critical: { box: "bg-critical-50 text-critical-700 ring-critical-200", dot: "bg-critical-500" },
  high: { box: "bg-high-50 text-high-700 ring-high-200", dot: "bg-high-500" },
  medium: { box: "bg-medium-50 text-medium-700 ring-medium-200", dot: "bg-medium-500" },
  low: { box: "bg-low-50 text-low-700 ring-low-200", dot: "bg-low-500" },
  info: { box: "bg-info-50 text-info-700 ring-info-200", dot: "bg-info-500" },
  success: { box: "bg-success-50 text-success-700 ring-success-200", dot: "bg-success-500" },
  warning: { box: "bg-warning-50 text-warning-700 ring-warning-200", dot: "bg-warning-500" },
  danger: { box: "bg-danger-50 text-danger-700 ring-danger-200", dot: "bg-danger-500" },
};

type BadgeProps = {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
};

export function Badge({ tone = "neutral", dot = false, children, className = "" }: BadgeProps) {
  const t = TONES[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${t.box} ${className}`}
    >
      {dot && <span className={`size-1.5 rounded-full ${t.dot}`} aria-hidden="true" />}
      {children}
    </span>
  );
}
