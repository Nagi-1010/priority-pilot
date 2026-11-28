import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { readSupabaseEnv } from "./env";

/**
 * Refreshes the Supabase session cookie for the incoming request and
 * returns the response to continue with, plus the signed-in user (or null).
 * `rewriteTo`: serve this internal URL instead (the hidden /[lang] segment) without changing the address bar.
 */
export async function updateSession(
  request: NextRequest,
  rewriteTo?: URL,
): Promise<{ response: NextResponse; user: User | null }> {
  const pass = () => (rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request }));
  let response = pass();

  const env = readSupabaseEnv();
  if (!env) {
    console.warn("[proxy] Supabase env vars are missing — treating everyone as logged out.");
    return { response, user: null };
  }

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Responses that set auth cookies must never be cached by a CDN.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getUser():
  // getUser() is what refreshes an expired session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}

/** Redirect while keeping any refreshed auth cookies from `response`. */
export function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";

  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  const cacheControl = response.headers.get("cache-control");
  if (cacheControl) redirect.headers.set("cache-control", cacheControl);
  return redirect;
}
