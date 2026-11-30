"use client";

import { useState } from "react";
import { Languages } from "lucide-react";
import { saveLocalePreference } from "@/app/preferences-actions";
import { Spinner } from "@/components/ui/Spinner";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n/config";
import { useT } from "@/i18n/client";
import { PREF_COOKIE_MAX_AGE } from "@/lib/preferences/theme";

/** Each language's name in itself, so it can be found from either language. */
const NATIVE_NAME: Record<Locale, string> = { ar: "العربية", en: "English" };

/**
 * Saves the cookie (the proxy serves the next request in that language), copies it to the profile,
 * then reloads: the language changes <html lang/dir>, so a full load is the clean way to switch.
 */
async function switchLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${PREF_COOKIE_MAX_AGE}; samesite=lax`;
  await saveLocalePreference(locale).catch(() => {});
  window.location.reload();
}

/** Top bar / auth pages: one button that switches to the other language ("English" ⇄ "العربية"). */
export function LanguageToggle() {
  const t = useT();
  const [pending, setPending] = useState(false);
  const other = LOCALES.find((l) => l !== t.locale)!;

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void switchLocale(other);
      }}
      lang={other}
      aria-label={t("language.switchTo", { language: NATIVE_NAME[other] })}
      title={t("language.switchTo", { language: NATIVE_NAME[other] })}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-ink-muted transition-colors outline-none hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-200 disabled:opacity-70"
    >
      {pending ? <Spinner /> : <Languages className="size-4" aria-hidden="true" />}
      <span className="hidden sm:inline">{NATIVE_NAME[other]}</span>
    </button>
  );
}

/** Settings page: both languages as a segmented radio group. */
export function LanguageChoice() {
  const t = useT();
  const [pending, setPending] = useState<Locale | null>(null);
  return (
    <div
      role="radiogroup"
      aria-label={t("language.label")}
      className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-surface-muted p-1"
    >
      {LOCALES.map((locale) => {
        const checked = (pending ?? t.locale) === locale;
        return (
          <button
            key={locale}
            type="button"
            role="radio"
            aria-checked={checked}
            lang={locale}
            disabled={pending !== null}
            onClick={() => {
              if (locale === t.locale) return;
              setPending(locale);
              void switchLocale(locale);
            }}
            className={`flex h-9 items-center justify-center gap-2 rounded-md px-2 text-sm transition-colors ${
              checked ? "bg-surface text-brand-700 shadow-card ring-1 ring-brand-200" : "text-ink-muted hover:text-ink"
            }`}
          >
            {pending === locale && <Spinner />}
            {NATIVE_NAME[locale]}
          </button>
        );
      })}
    </div>
  );
}
