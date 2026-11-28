"use client";

import { useT } from "@/i18n/client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { saveThemePreference } from "@/app/preferences-actions";
import { iconButtonClasses } from "@/components/ui/IconButton";
import type { ThemePref } from "@/lib/preferences/theme";
import { applyThemePref, readThemePref, subscribeThemePref } from "@/lib/preferences/theme-client";

export const THEME_OPTIONS: { value: ThemePref; icon: LucideIcon }[] = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
];

/** Current preference from the cookie; null while hydrating (the server can't know it). */
export function useThemePref(): ThemePref | null {
  return useSyncExternalStore(subscribeThemePref, readThemePref, () => null);
}

/** Applies a new theme now (cookie + <html>) and saves it to the profile in the background. */
export function chooseTheme(pref: ThemePref) {
  applyThemePref(pref);
  saveThemePreference(pref).catch(() => {});
}

/** Top-bar button: shows the current theme's icon and opens a small menu with the three choices. */
export function ThemeToggle() {
  const t = useT();
  const pref = useThemePref();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Signing in can restore a theme saved on another device (server-set cookie) during a client-side
  // navigation, where the <head> script doesn't run again: re-apply the cookie once here.
  useEffect(() => applyThemePref(readThemePref()), []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = THEME_OPTIONS.find((o) => o.value === pref);
  const Icon = current?.icon ?? Sun;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("theme.label")}
        title={t("theme.label")}
        className={iconButtonClasses}
      >
        <Icon className={`size-4.5 ${pref ? "" : "opacity-0"}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t("theme.label")}
          className="absolute end-0 top-full z-40 mt-2 w-44 origin-top animate-pop-in rounded-xl border border-line bg-surface p-1.5 shadow-popover"
        >
          {THEME_OPTIONS.map(({ value, icon: OptionIcon }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={pref === value}
              onClick={() => {
                chooseTheme(value);
                setOpen(false);
              }}
              className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink-muted transition-colors hover:bg-canvas hover:text-ink aria-checked:text-ink"
            >
              <OptionIcon className="size-4" aria-hidden="true" />
              {t(`theme.${value}`)}
              {pref === value && <Check className="ms-auto size-4 text-brand-700" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Settings page: the same three choices as a segmented radio group. */
export function ThemeChoice() {
  const t = useT();
  const pref = useThemePref();
  return (
    <div role="radiogroup" aria-label={t("theme.label")} className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-muted p-1">
      {THEME_OPTIONS.map(({ value, icon: OptionIcon }) => {
        const checked = pref === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => chooseTheme(value)}
            className={`flex h-9 items-center justify-center gap-2 rounded-md px-2 text-sm transition-colors ${
              checked ? "bg-surface text-brand-700 shadow-card ring-1 ring-brand-200" : "text-ink-muted hover:text-ink"
            }`}
          >
            <OptionIcon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t(`theme.${value}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
