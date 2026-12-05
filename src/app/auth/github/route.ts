import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { isCustomHost } from "@/lib/domain";
import { OAUTH_PENDING_COOKIE, OAUTH_PENDING_MAX_AGE, githubStartUrl, safeNextPath } from "@/lib/auth-utils";

/**
 * Start GitHub sign-in. The API runs the OAuth flow (state, PKCE) and sends the browser
 * back to /auth/callback with tokens in the URL fragment. The pending cookie proves this
 * browser asked for it, so a crafted callback link can't sign someone into another account.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { env } = await getCloudflareContext({ async: true });
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  // The API only returns GitHub sign-ins to a fixed list of addresses, which a user's own
  // domain isn't on. Email sign-in works there.
  if (isCustomHost(request.headers.get("host"))) {
    return NextResponse.redirect(new URL(`/login?${new URLSearchParams({ next, error: "github" })}`, request.url), 303);
  }
  const callback = new URL("/auth/callback", request.nextUrl.origin).toString();

  const res = NextResponse.redirect(githubStartUrl(env.API_URL, callback), 303);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(OAUTH_PENDING_COOKIE, next, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth",
    maxAge: OAUTH_PENDING_MAX_AGE,
  });
  return res;
}
