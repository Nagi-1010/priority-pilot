"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/user";
import { isThemePref } from "@/lib/preferences/theme";

/**
 * Copies the theme the user just picked into profiles.theme, so it follows them to other devices.
 * The cookie (set in the browser) already applied it. Best effort: if the column doesn't exist yet
 * (migration not run) or the update fails, nothing breaks. No refresh(): nothing on the page changes.
 */
export async function saveThemePreference(theme: string): Promise<void> {
  if (!isThemePref(theme)) return;
  const user = await getCurrentUser();
  const supabase = await createClient();
  await supabase.from("profiles").update({ theme }).eq("id", user.id);
}
