import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { redirectWithCookies, updateSession } from "@/lib/supabase/proxy";
import { NEXT_COOKIE, safeNextPath } from "@/lib/sharing/roles";

// Next.js 16 renamed `middleware.ts` to `proxy.ts` — same idea, new name.

const PROTECTED_PREFIXES = ["/dashboard"];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // /ar/… and /en/… are internal routes: send visitors to the clean address.
  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(first.length + 1) || "/";
    return Response.redirect(url);
  }

  // Serve every page from the hidden /[lang] segment chosen by the `locale` cookie (Arabic by default).
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie) ? cookie : DEFAULT_LOCALE;
  const target = request.nextUrl.clone();
  target.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;

  const { response, user } = await updateSession(request, target);

  const isProtected =
    pathname === "/" ||
    PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (!user && isProtected) {
    const redirect = redirectWithCookies(request, response, "/login");
    // Come back to this page after signing in (an invite link, for example). Our own pages only.
    const next = safeNextPath(pathname + request.nextUrl.search);
    if (next && next !== "/dashboard") {
      redirect.cookies.set(NEXT_COOKIE, next, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 30 });
    }
    return redirect;
  }

  if (user && (isAuthPage || pathname === "/")) {
    return redirectWithCookies(request, response, "/dashboard");
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};
