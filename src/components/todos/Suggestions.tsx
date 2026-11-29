"use client";

import { Plus, X } from "lucide-react";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/translate";
import { relativeDueLabel } from "@/lib/dashboard/dates";
import { myDaySuggestions, type Todo } from "@/lib/todos/lists";
import { IconButton } from "@/components/ui/IconButton";

/** «اقتراحات» for «يومي»: overdue, due today, and yesterday's «يومي» left undone — one click adds each. */
export function Suggestions({
  todos,
  today,
  onAdd,
  onClose,
}: {
  todos: Todo[];
  today: string;
  onAdd: (todo: Todo) => void;
  onClose: () => void;
}) {
  const t = useT();
  const s = myDaySuggestions(todos, today);
  const groups: { key: string; label: MessageKey; items: Todo[] }[] = [
    { key: "overdue", label: "todos.suggestions.overdue", items: s.overdue },
    { key: "today", label: "todos.suggestions.dueToday", items: s.dueToday },
    { key: "yesterday", label: "todos.suggestions.yesterday", items: s.fromYesterday },
  ];
  const empty = groups.every((g) => g.items.length === 0);

  return (
    <section
      aria-label={t("todos.suggestions.title")}
      className="animate-fade-in space-y-4 rounded-xl border border-line bg-surface-muted p-4"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">{t("todos.suggestions.title")}</h2>
        <IconButton label={t("common.close")} onClick={onClose} className="-my-2 -me-2">
          <X className="size-4" aria-hidden="true" />
        </IconButton>
      </header>
      {empty ? (
        <p className="text-sm text-ink-muted">{t("todos.suggestions.empty")}</p>
      ) : (
        groups.map(
          (g) =>
            g.items.length > 0 && (
              <div key={g.key} className="space-y-1.5">
                <h3 className={`text-xs font-semibold ${g.key === "overdue" ? "text-danger-700" : "text-ink-muted"}`}>
                  {t(g.label)} <span className="tabular">({g.items.length})</span>
                </h3>
                <ul className="space-y-1.5">
                  {g.items.map((todo) => (
                    <li key={todo.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface py-1.5 ps-3 pe-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink auto-dir" dir="auto">
                          {todo.title}
                        </p>
                        {todo.due_date && (
                          <p className={`text-xs ${todo.due_date < today ? "text-danger-700" : "text-ink-subtle"}`}>
                            {t(relativeDueLabel(todo.due_date, today))}
                          </p>
                        )}
                      </div>
                      <IconButton
                        label={t("todos.suggestions.add", { title: todo.title })}
                        onClick={() => onAdd(todo)}
                        className="text-brand-700"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              </div>
            ),
        )
      )}
    </section>
  );
}
