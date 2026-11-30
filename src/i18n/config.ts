/**
 * Languages. Arabic is the default (RTL); English is LTR. The choice lives in the `locale` cookie;
 * src/proxy.ts rewrites every URL to the hidden /[lang]/… segment, so links never carry a prefix.
 * Pure module: safe for the proxy, server, client and tests.
 */
export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Intl locale: Gregorian calendar and Latin digits in both languages. */
export function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-US";
}
