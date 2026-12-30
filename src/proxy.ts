import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

const OPEN_PAGES = ["/login", "/sign-up", "/forgot-password"];

/** Only scripts with the secret number of this request can run on the page. */
function contentRules(nonce: string): string {
  const isDevelopment = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    /* The bars and charts set their size with style attributes. */
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/**
 * Sends visitors without a login to the login page early, and adds the security header.
 * This is not the protection: every page and action checks the login itself.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  /* An action answers with its own redirect. A redirect from here would look like a lost connection. */
  const isAction = request.headers.has("next-action");
  if (!isAction && !getSessionCookie(request) && !OPEN_PAGES.includes(pathname))
    return NextResponse.redirect(new URL("/login", request.url));

  const rules = contentRules(Buffer.from(crypto.randomUUID()).toString("base64"));
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", rules);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", rules);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/|.*\\.(?:png|ico|svg|webmanifest)$).*)",
      /* Data that Next.js loads in the background is no page. It is protected by the page itself. */
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};
