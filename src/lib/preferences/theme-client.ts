import { isThemePref, PREF_COOKIE_MAX_AGE, THEME_COOKIE, type ThemePref } from "./theme";

/** Browser-only helpers for the theme cookie (used by the toggles through useThemePref). */
const EVENT = "themechange";

export function readThemePref(): ThemePref {
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  return m && isThemePref(m[1]) ? m[1] : "system";
}

/** Saves the cookie and applies it to <html> right away (same rule as THEME_SCRIPT). */
export function applyThemePref(pref: ThemePref) {
  document.cookie = `${THEME_COOKIE}=${pref}; path=/; max-age=${PREF_COOKIE_MAX_AGE}; samesite=lax`;
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeThemePref(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}
