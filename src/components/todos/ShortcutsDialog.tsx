"use client";

import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/translate";
import { Dialog } from "@/components/ui/Dialog";

const ROWS: { keys: string[]; label: MessageKey }[] = [
  { keys: ["N"], label: "todos.shortcuts.new" },
  { keys: ["↑", "↓"], label: "todos.shortcuts.move" },
  { keys: ["Enter"], label: "todos.shortcuts.open" },
  { keys: ["X"], label: "todos.shortcuts.done" },
  { keys: ["S"], label: "todos.shortcuts.star" },
  { keys: ["M"], label: "todos.shortcuts.myday" },
  { keys: ["Delete", "⌫"], label: "todos.shortcuts.delete" },
  { keys: ["Esc"], label: "todos.shortcuts.close" },
  { keys: ["?"], label: "todos.shortcuts.help" },
];

/** «?»: the to-do list's keyboard shortcuts. */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog open={open} onClose={onClose} title={t("todos.shortcuts.title")} size="sm">
      <div className="space-y-4 px-5 py-4">
        <dl className="divide-y divide-line">
          {ROWS.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 py-2">
              <dt className="text-sm text-ink-muted">{t(r.label)}</dt>
              <dd className="flex shrink-0 gap-1" dir="ltr">
                {r.keys.map((k) => (
                  <kbd
                    key={k}
                    className="tabular grid h-6 min-w-6 place-items-center rounded-md border border-line-strong bg-surface-muted px-1.5 font-sans text-xs font-medium text-ink shadow-[0_1px_0_var(--color-line-strong)]"
                  >
                    {k}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-5 text-ink-subtle">{t("todos.shortcuts.note")}</p>
      </div>
    </Dialog>
  );
}
