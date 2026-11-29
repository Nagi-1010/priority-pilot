"use client";

import { useSyncExternalStore } from "react";
import { isSort, type SortKey } from "@/lib/todos/lists";

/** Default order per list: «مهم» by importance + due date, «مخطط» by due date, the rest manual. */
export const defaultSort = (list: string): SortKey =>
  list === "important" ? "importance" : list === "planned" ? "due" : "manual";

const EVENT = "pp-todo-sort";
const storageKey = (list: string) => `pp-todo-sort:${list}`;

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** The chosen order of a list, kept in this browser (localStorage). */
export function useSort(list: string): [SortKey, (s: SortKey) => void] {
  const fallback = defaultSort(list);
  const sort = useSyncExternalStore(
    subscribe,
    () => {
      const v = window.localStorage.getItem(storageKey(list));
      return v && isSort(v) ? v : fallback;
    },
    () => fallback,
  );
  const set = (s: SortKey) => {
    if (s === fallback) window.localStorage.removeItem(storageKey(list));
    else window.localStorage.setItem(storageKey(list), s);
    window.dispatchEvent(new Event(EVENT));
  };
  return [sort, set];
}
