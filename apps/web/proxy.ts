import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing, isLocale } from "./i18n/routing";

const intl = createMiddleware(routing);

/** Areas that need a signed-in user (optimistic check of the session cookie; the API enforces it). */
const PROTECTED = /^\/(dashboard|wizard|profile|billing)(\/|$)/;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const [, maybeLocale, ...rest] = pathname.split("/");
  if (isLocale(maybeLocale)) {
    const inner = `/${rest.join("/")}`;
    if (PROTECTED.test(inner) && !request.cookies.get("session")) {
      const url = request.nextUrl.clone();
      url.pathname = `/${maybeLocale}/login`;
      url.search = `?next=${encodeURIComponent(`${inner}${search}`)}`;
      return NextResponse.redirect(url);
    }
  }
  return intl(request);
}

export const config = {
  // Everything except API, internal render route, the design QA harness, Next internals and static files.
  matcher: ["/((?!api|render|qa|_next|_vercel|.*\\..*).*)"],
};
