type Tone = "brand" | "success" | "warning" | "danger";

const TONES: Record<Tone, string> = {
  brand: "bg-brand-500",
  success: "bg-success-500",
  warning: "bg-warning-500",
  danger: "bg-danger-500",
};

type ProgressBarProps = { value: number; tone?: Tone; label?: string; className?: string };

/** value is 0–100. Fills from the start (right) edge in RTL. */
export function ProgressBar({ value, tone = "brand", label, className = "" }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-1.5 w-full overflow-hidden rounded-full bg-canvas ring-1 ring-line ring-inset ${className}`}
    >
      <div className={`h-full rounded-full transition-[width] duration-500 ${TONES[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
