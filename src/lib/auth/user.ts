import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
};

/**
 * Returns the signed-in user with a display name, or redirects to /login.
 * Wrapped in React `cache` so several components can call it in one request
 * without hitting Supabase twice. Reads cookies → call it inside <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  // The Supabase client calls Date.now() internally, which Cache Components
  // rejects during prerendering. Wait for the real request before touching it.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // RLS: this only ever returns the user's own profile row.
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const metadataName =
    typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";

  return {
    id: user.id,
    email: user.email ?? "",
    name: profile?.full_name?.trim() || metadataName.trim() || user.email || "مستخدم",
  };
});
