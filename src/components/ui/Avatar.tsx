const PALETTE = [
  "bg-brand-100 text-brand-700",
  "bg-info-50 text-info-700",
  "bg-success-50 text-success-700",
  "bg-high-50 text-high-700",
  "bg-critical-50 text-critical-700",
  "bg-warning-50 text-warning-700",
];

const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-9 text-sm",
} as const;

/**
 * First letter of the first two words ("محمد عبدالله" → "م‌ع").
 * Joined with a zero-width non-joiner so Arabic letters stay separate glyphs.
 */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    // Skip the Arabic definite article: "العتيبي" → "ع".
    .map((p) => (p.length > 3 && p.startsWith("ال") ? p.charAt(2) : p.charAt(0)).toUpperCase())
    .join("‌");
}

function colorFor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

type AvatarProps = { name: string; size?: keyof typeof SIZES; className?: string };

export function Avatar({ name, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      title={name}
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold ring-2 ring-surface select-none ${SIZES[size]} ${colorFor(name)} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
