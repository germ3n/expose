import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing, isLocale } from "./i18n/routing";

const intl = createMiddleware(routing);

/** Areas that need a signed-in user (optimistic check of the session cookie; the API enforces it). */
const PROTECTED = /^\/(dashboard|wizard|profile|billing)(\/|$)/;

const REF_CODE = /^[A-Z0-9]{6,16}$/;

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
  const response = intl(request);
  // Affiliate link (/?ref=CODE): remember the code so the API can attribute a later sign-up. First code wins.
  const ref = request.nextUrl.searchParams.get("ref")?.toUpperCase();
  if (ref && REF_CODE.test(ref) && !request.cookies.get("ref")) {
    response.cookies.set("ref", ref, { maxAge: 30 * 86400, path: "/", sameSite: "lax", httpOnly: true, secure: request.nextUrl.protocol === "https:" });
  }
  return response;
}

export const config = {
  // Everything except API, internal render route, Next internals and static files.
  matcher: ["/((?!api|render|_next|_vercel|.*\\..*).*)"],
};
