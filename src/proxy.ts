import { NextResponse, type NextRequest } from "next/server";
import { isValidSessionToken, SESSION_COOKIE } from "@/auth/session-token";
import { requireEnv } from "@/env";

const LOGIN_PATH = "/login";

// The first line of the auth gate: no request reaches a page without a
// session. Pages and server actions still check the session themselves.
export function proxy(request: NextRequest) {
  const hasSession = isValidSessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
    requireEnv("SESSION_SECRET"),
    new Date(),
  );
  const onLoginPage = request.nextUrl.pathname === LOGIN_PATH;

  if (!hasSession && !onLoginPage) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }
  if (hasSession && onLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
