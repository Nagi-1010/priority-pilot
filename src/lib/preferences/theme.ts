/**
 * Theme preference: "light" | "dark" | "system". Stored in the `theme` cookie (read before paint by
 * THEME_SCRIPT, so there is no flash) and, when signed in, in profiles.theme.
 * Pure module: safe for server, client and tests.
 */
export const THEMES = ["light", "dark", "system"] as const;
export type ThemePref = (typeof THEMES)[number];

export const THEME_COOKIE = "theme";
export const PREF_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // one year

export function isThemePref(value: unknown): value is ThemePref {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/**
 * Inline <head> script: resolves the cookie (or "system") to light/dark on <html data-theme> before the
 * first paint, and follows OS changes while the preference is "system".
 */
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)");function a(){var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/),p=m?m[1]:"system";d.dataset.theme=p==="dark"||(p==="system"&&q.matches)?"dark":"light"}a();q.addEventListener("change",a)}catch(e){}})()`;
