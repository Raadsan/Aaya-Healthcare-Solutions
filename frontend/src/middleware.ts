import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/auth",
  "/ecommerce",
  "/inventory",
  "/accounting",
  "/profile",
  "/config",
  "/dashboard",
];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function middleware(request: NextRequest) {
  if (!isProtectedPath(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const authed = request.cookies.get("ecommerce.auth")?.value === "1";
  if (authed) {
    return NextResponse.next();
  }

  const login = request.nextUrl.clone();
  login.pathname = "/";
  login.search = "";
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/auth/:path*",
    "/ecommerce/:path*",
    "/inventory/:path*",
    "/accounting/:path*",
    "/profile/:path*",
    "/config/:path*",
    "/dashboard/:path*",
    "/auth",
    "/ecommerce",
    "/inventory",
    "/accounting",
    "/profile",
    "/config",
    "/dashboard",
  ],
};
