import { Avatar } from "@/components/ui/Avatar";

/** Overlapping avatars of a project's people (owner first), with "+N" past `max`. */
export function PeopleStack({ names, max = 4, label }: { names: string[]; max?: number; label: string }) {
  if (!names.length) return null;
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span className="flex items-center" role="img" aria-label={label} title={names.join("، ")}>
      {shown.map((name, i) => (
        <Avatar key={`${name}-${i}`} name={name} size="xs" className={i ? "-ms-1.5" : ""} />
      ))}
      {extra > 0 && (
        <span className="tabular -ms-1.5 inline-grid size-6 place-items-center rounded-full bg-canvas text-[10px] font-semibold text-ink-muted ring-2 ring-surface">
          +{extra}
        </span>
      )}
    </span>
  );
}
