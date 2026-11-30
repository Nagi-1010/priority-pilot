"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Drag to reorder without a library: pointer events on a handle (mouse, pen and touch; the
 * handle has `touch-action: none`), plus ↑/↓ on the focused handle. Items carry `data-todo-id`.
 * `commit` receives the new order of all ids.
 */
export function useReorder(ids: string[], commit: (ids: string[]) => void) {
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const order = drag?.order ?? ids;

  function onMove(e: PointerEvent) {
    if (!drag || !listRef.current) return;
    const others = [...listRef.current.querySelectorAll<HTMLElement>("[data-todo-id]")].filter(
      (el) => el.dataset.todoId !== drag.id,
    );
    let idx = others.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    if (idx === -1) idx = others.length;
    const rest = others.map((el) => el.dataset.todoId!);
    const next = [...rest.slice(0, idx), drag.id, ...rest.slice(idx)];
    if (next.join() !== drag.order.join()) setDrag({ ...drag, order: next });
  }

  function onEnd() {
    if (drag && drag.order.join() !== ids.join()) commit(drag.order);
    setDrag(null);
  }

  const handle = (id: string) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation(); // not a long press on the row

      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ id, order: ids });
    },
    onPointerMove: onMove,
    onPointerUp: onEnd,
    onPointerCancel: () => setDrag(null),
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      const i = ids.indexOf(id);
      const j = e.key === "ArrowUp" ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= ids.length) return;
      const next = [...ids];
      [next[i], next[j]] = [next[j], next[i]];
      commit(next);
    },
  });

  return { listRef, order, draggingId: drag?.id ?? null, handle };
}
