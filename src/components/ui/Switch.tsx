type SwitchProps = { name: string; label: string; description?: string; defaultChecked?: boolean };

/** Checkbox styled as a toggle switch. Submits "on" when checked. The knob slides toward the end side. */
export function Switch({ name, label, description, defaultChecked }: SwitchProps) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line bg-surface px-3.5 py-3 transition-colors hover:border-line-strong">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-5 text-ink-subtle">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-5 w-9 rounded-full bg-line-strong transition-colors peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-200" />
        <span className="absolute start-0.5 top-0.5 size-4 rounded-full bg-on-brand shadow-sm transition-transform rtl:peer-checked:-translate-x-4 ltr:peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
