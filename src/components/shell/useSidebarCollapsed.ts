"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "pp:sidebar-collapsed";
const EVENT = "pp:sidebar-change";

// In-memory fallback so the toggle still works when storage is blocked.
let memory = false;

function read(): boolean {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored === null ? memory : stored === "1";
  } catch {
    return memory;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Sidebar collapsed state, remembered per browser (defaults to expanded). */
export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);

  const toggle = useCallback(() => {
    memory = !read();
    try {
      window.localStorage.setItem(KEY, memory ? "1" : "0");
    } catch {
      // Storage blocked: keep the in-memory value only.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { collapsed, toggle };
}
