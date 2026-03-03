import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "auth";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) {
    return NextResponse.next();
  }

  if (
    pathname === "/login" ||
    pathname === "/api/login" ||
    pathname.startsWith("/api/demo/") ||
    pathname.startsWith("/demo")
  ) {
    return NextResponse.next();
  }

  const auth = req.cookies.get(COOKIE_NAME)?.value;
  if (auth !== "1") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico).*)"],
};
