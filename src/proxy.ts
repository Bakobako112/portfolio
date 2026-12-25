import { NextResponse, type NextRequest } from "next/server";
import { APPS } from "@/lib/apps";
import { PRODUCT_IDS } from "@/lib/catalog";
import { isUuid, WORKSPACE_COOKIE } from "@/lib/workspace-cookie";

export function proxy(request: NextRequest) {
  if (isUnknownPage(request.nextUrl.pathname)) return NextResponse.rewrite(new URL("/404", request.url));
  if (isUuid(request.cookies.get(WORKSPACE_COOKIE)?.value)) return NextResponse.next();

  const id = crypto.randomUUID();
  // set it on the request too so the first page load has it
  request.cookies.set(WORKSPACE_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(WORKSPACE_COOKIE, id, {
    httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:",
    path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

const PAGES: Record<string, Set<string>> = {
  "/work": new Set(APPS.map((app) => app.id)),
  "/apps/updraft": new Set([...PRODUCT_IDS, "cart"]),
};

// pages stream, so notFound() is too late to send a real 404
function isUnknownPage(pathname: string) {
  const slash = pathname.lastIndexOf("/");
  const known = PAGES[pathname.slice(0, slash)];
  return known !== undefined && !known.has(pathname.slice(slash + 1));
}

export const config = {
  matcher: ["/((?!_next/|.*\\.(?:png|svg|ico|txt)$).*)"],
};
