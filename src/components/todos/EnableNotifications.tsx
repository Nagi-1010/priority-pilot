"use client";

import { BellOff, BellRing, Check } from "lucide-react";
import { useT } from "@/i18n/client";
import { toast } from "@/components/ui/Toast";
import { requestPermission, usePermission } from "./notifications";

/**
 * «فعّل الإشعارات»: asks the browser once. `compact` (the to-do header) shows only while the
 * choice is still open; the full version (settings) also says when it is on or blocked.
 */
export function EnableNotifications({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const permission = usePermission();
  if (permission === null) return null;
  if (compact && permission !== "default") return null;

  if (permission === "granted")
    return (
      <p className="inline-flex items-center gap-2 text-sm text-success-700">
        <Check className="size-4" aria-hidden="true" />
        {t("todos.notifications.on")}
      </p>
    );
  if (permission === "denied" || permission === "unsupported")
    return (
      <p className="inline-flex items-start gap-2 text-sm text-ink-muted">
        <BellOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t(permission === "denied" ? "todos.notifications.blocked" : "todos.notifications.unsupported")}
      </p>
    );

  return (
    <button
      type="button"
      onClick={async () => {
        const result = await requestPermission();
        if (result === "granted") toast(t("todos.notifications.enabled"));
        else if (result === "denied") toast(t("todos.notifications.blocked"), "error");
      }}
      className={
        compact
          ? "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50"
          : "inline-flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-3.5 text-sm font-medium text-on-brand transition-colors hover:bg-brand-700"
      }
    >
      <BellRing className="size-4" aria-hidden="true" />
      <span className={compact ? "hidden sm:inline" : ""}>{t("todos.notifications.enable")}</span>
    </button>
  );
}
