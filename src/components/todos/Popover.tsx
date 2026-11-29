"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Closes on a pointer down outside `ref` or on Escape (Escape does not reach other handlers). */
export function useDismiss(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [ref, open, close]);
}

export const panelClasses =
  "z-50 w-64 max-w-[calc(100vw-1.5rem)] animate-pop-in rounded-xl border border-line bg-surface p-1.5 text-ink shadow-popover";

export const menuItemClasses =
  "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-sm transition-colors hover:bg-canvas focus-visible:bg-canvas disabled:opacity-50";

export function MenuItem({
  icon,
  children,
  hint,
  onClick,
  danger,
}: {
  icon?: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`${menuItemClasses} ${danger ? "text-danger-700" : "text-ink-muted hover:text-ink focus-visible:text-ink"}`}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="tabular shrink-0 text-xs text-ink-subtle">{hint}</span>}
    </button>
  );
}

export const MenuSeparator = () => <div role="separator" className="my-1 h-px bg-line" />;

/**
 * A button that opens a small panel under it. `children(close)` renders the panel content.
 * The panel is `fixed` and kept inside the viewport (it never widens the page on phones);
 * it opens above the button when there is no room below, and closes when the page scrolls.
 */
export function Popover({
  label,
  button,
  buttonClassName,
  children,
  onClose,
  className = "relative",
}: {
  className?: string;
  label: string;
  button: ReactNode;
  buttonClassName: string;
  children: (close: () => void) => ReactNode;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    setPos(null);
    onClose?.();
  }, [onClose]);
  useDismiss(ref, open, close);

  useLayoutEffect(() => {
    if (!open || !panelRef.current || !triggerRef.current) return;
    const place = () => {
      const tr = triggerRef.current!.getBoundingClientRect();
      const { width, height } = panelRef.current!.getBoundingClientRect();
      const m = 8;
      const rtl = document.documentElement.dir === "rtl";
      const left = Math.min(Math.max(m, rtl ? tr.right - width : tr.left), window.innerWidth - width - m);
      const below = tr.bottom + 6;
      const top = below + height > window.innerHeight - m && tr.top - height - 6 > m ? tr.top - height - 6 : below;
      setPos({ left, top });
    };
    place();
    const onScroll = (e: Event) => {
      if (!panelRef.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  return (
    <div ref={ref} className={className}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => (open ? close() : setOpen(true))}
        className={buttonClassName}
      >
        {button}
      </button>
      {open && (
        <div
          ref={panelRef}
          role="menu"
          style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
          className={`fixed ${panelClasses}`}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}
