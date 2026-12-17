import { NextResponse } from "next/server";
import {
  isAdminHostname,
  isAdminHostSeparationEnabled,
} from "@/lib/admin-routes";

const NOINDEX_HEADER = "noindex, nofollow, noarchive";

function withNoIndex(response) {
  response.headers.set("X-Robots-Tag", NOINDEX_HEADER);
  return response;
}

export function proxy(request) {
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const { pathname } = request.nextUrl;

  if (isAdminHostname(host)) {
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return NextResponse.next();
    }

    if (
      pathname === "/robots.txt" ||
      pathname === "/sitemap.xml" ||
      pathname.startsWith("/order-success/")
    ) {
      return withNoIndex(NextResponse.next());
    }

    if (pathname === "/admin-login") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return withNoIndex(NextResponse.redirect(url, 307));
    }

    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const url = request.nextUrl.clone();
      url.pathname =
        pathname === "/admin" ? "/" : pathname.slice("/admin".length) || "/";
      return withNoIndex(NextResponse.redirect(url, 307));
    }

    const targetPath =
      pathname === "/login"
        ? "/admin-login"
        : pathname === "/"
          ? "/admin"
          : `/admin${pathname}`;

    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    return withNoIndex(NextResponse.rewrite(url));
  }

  if (isAdminHostSeparationEnabled()) {
    if (
      pathname === "/admin" ||
      pathname.startsWith("/admin/") ||
      pathname === "/admin-login" ||
      pathname.startsWith("/admin-login/")
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/__not-found-admin__";
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2|css|js)$).*)",
  ],
};
