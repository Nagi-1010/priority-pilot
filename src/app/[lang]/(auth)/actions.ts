"use server";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { msg, type Msg } from "@/i18n/translate";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { CONFIG_ERROR, translateAuthError } from "@/lib/auth/errors";
import { isThemePref, PREF_COOKIE_MAX_AGE, THEME_COOKIE } from "@/lib/preferences/theme";
import { NEXT_COOKIE, safeNextPath } from "@/lib/sharing/roles";
import {
  hasErrors,
  readLoginForm,
  readSignupForm,
  validateLogin,
  validateSignup,
  type FieldErrors,
  type LoginField,
  type SignupField,
} from "@/lib/auth/validation";

export type AuthFormState<Field extends string> = {
  /** General error shown above the form. */
  error?: Msg;
  /** Success / info message shown above the form. */
  message?: Msg;
  fieldErrors?: FieldErrors<Field>;
  /** Non-secret values echoed back so the form keeps them after a failed submit. */
  values?: { email?: string; fullName?: string };
};

export type LoginState = AuthFormState<LoginField>;
export type SignupState = AuthFormState<SignupField>;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const input = readLoginForm(formData);
  const values = { email: input.email };

  const fieldErrors = validateLogin(input);
  if (hasErrors(fieldErrors)) return { fieldErrors, values };
  if (!readSupabaseEnv()) return { error: CONFIG_ERROR, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error) return { error: translateAuthError(error), values };

  await restoreSavedPreferences(supabase, data.user.id);
  const store = await cookies();
  const next = safeNextPath(store.get(NEXT_COOKIE)?.value);
  store.delete(NEXT_COOKIE);
  redirect(next ?? "/dashboard");
}

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const input = readSignupForm(formData);
  const values = { email: input.email, fullName: input.fullName };

  const fieldErrors = validateSignup(input);
  if (hasErrors(fieldErrors)) return { fieldErrors, values };
  if (!readSupabaseEnv()) return { error: CONFIG_ERROR, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    // Stored in raw_user_meta_data; the DB trigger copies it into public.profiles.
    options: { data: { full_name: input.fullName } },
  });
  if (error) return { error: translateAuthError(error), values };

  // With email confirmation on, Supabase hides "already registered" by returning
  // a user with no identities instead of an error.
  if (data.user && data.user.identities?.length === 0) {
    return { error: translateAuthError({ code: "user_already_exists" }), values };
  }

  // Email confirmation is on: no session until the user clicks the link.
  if (!data.session) {
    return {
      message: msg("auth.signup.confirmEmail"),
      values,
    };
  }

  redirect("/dashboard");
}

export async function logout() {
  if (readSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

/**
 * A theme or language saved on another device wins over this browser's cookies after signing in.
 * Best effort: a missing column (migration not run yet) or no saved value keeps the cookies as they are.
 */
async function restoreSavedPreferences(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase.from("profiles").select("theme, locale").eq("id", userId).maybeSingle();
  const jar = await cookies();
  // Not httpOnly: the pre-paint theme script and the language toggle read them in the browser.
  const options = { path: "/", maxAge: PREF_COOKIE_MAX_AGE, sameSite: "lax", httpOnly: false } as const;
  if (isThemePref(data?.theme)) jar.set(THEME_COOKIE, data.theme, options);
  if (isLocale(data?.locale)) jar.set(LOCALE_COOKIE, data.locale, options);
}
