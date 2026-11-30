"use server";

import { isLocale } from "@/i18n/config";
import { isThemePref } from "@/lib/preferences/theme";
import { createClient } from "@/lib/supabase/server";

/**
 * Copies a preference the user just picked (theme or language) into their profile, so it follows them to
 * other devices. The cookie (set in the browser) already applied it. Best effort and silent: signed out
 * (the toggles also live on the login page), a missing column or a failed update changes nothing.
 * No refresh(): the page applies the change itself.
 */
async function savePreference(column: "theme" | "locale", value: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("profiles").update({ [column]: value }).eq("id", user.id);
}

export async function saveThemePreference(theme: string): Promise<void> {
  if (isThemePref(theme)) await savePreference("theme", theme);
}

export async function saveLocalePreference(locale: string): Promise<void> {
  if (isLocale(locale)) await savePreference("locale", locale);
}
