"use client";

import { useSyncExternalStore } from "react";

/** Browser notification permission, live: "unsupported" where the Notification API is missing. */
export type Permission = NotificationPermission | "unsupported";

const EVENT = "pp-notification-permission";

function read(): Permission {
  return typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  // The user may change it from the browser's site settings while the app is open.
  let status: PermissionStatus | undefined;
  navigator.permissions
    ?.query({ name: "notifications" })
    .then((s) => {
      status = s;
      s.addEventListener("change", cb);
    })
    .catch(() => {});
  return () => {
    window.removeEventListener(EVENT, cb);
    status?.removeEventListener("change", cb);
  };
}

/** null while server rendering (nothing to show yet). */
export function usePermission(): Permission | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export async function requestPermission(): Promise<Permission> {
  if (read() === "unsupported") return "unsupported";
  const result = await Notification.requestPermission();
  window.dispatchEvent(new Event(EVENT));
  return result;
}

/**
 * Shows a system notification (the app is open or installed). `tag` makes the OS replace a
 * second one with the same key instead of stacking it. A click focuses the app and opens `href`.
 */
export function showSystemNotification(
  title: string,
  opts: { body: string; tag: string; lang: string; dir: "rtl" | "ltr"; onClick: () => void },
) {
  if (read() !== "granted") return false;
  try {
    const n = new Notification(title, {
      body: opts.body,
      tag: opts.tag,
      lang: opts.lang,
      dir: opts.dir,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    });
    n.onclick = () => {
      window.focus();
      opts.onClick();
      n.close();
    };
    return true;
  } catch {
    // Some mobile browsers only allow notifications from a service worker (closed-app push is
    // planned separately, see docs/v2-plan.md); the in-app message and the bell still show it.
    return false;
  }
}
