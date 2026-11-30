import { List } from "lucide-react";
import type { ListColor, TodoList } from "@/lib/todos/lists";

/** Text colour per list colour (full class names so Tailwind sees them). */
export const LIST_TEXT: Record<ListColor, string> = {
  brand: "text-brand-700",
  violet: "text-violet-700",
  success: "text-success-700",
  warning: "text-warning-700",
  info: "text-info-700",
  danger: "text-danger-700",
};

/** Solid swatch per list colour (colour picker). */
export const LIST_FILL: Record<ListColor, string> = {
  brand: "bg-brand-600",
  violet: "bg-violet-600",
  success: "bg-success-600",
  warning: "bg-warning-600",
  info: "bg-info-600",
  danger: "bg-danger-600",
};

export const LIST_ICONS = ["📋", "🏠", "💼", "🛒", "📚", "🎯", "💡", "✈️", "❤️", "🏃", "🧾", "🎉"] as const;

export const listText = (color: string) => LIST_TEXT[(color in LIST_TEXT ? color : "brand") as ListColor];

/** A custom list's emoji, or the list icon in its colour. */
export function ListGlyph({ list, className = "size-4" }: { list: Pick<TodoList, "color" | "icon">; className?: string }) {
  if (list.icon)
    return (
      <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center text-[0.9rem] leading-none">
        {list.icon}
      </span>
    );
  return <List className={`${className} shrink-0 ${listText(list.color)}`} aria-hidden="true" />;
}
