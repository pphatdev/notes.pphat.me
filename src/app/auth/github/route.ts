import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_HOST, hostName, isCustomHost } from "@/lib/domain";
import { HANDOFF_NONCE_COOKIE, encodePending, handoffSecret, isNonce, newNonce } from "@/lib/handoff";
import { OAUTH_PENDING_COOKIE, OAUTH_PENDING_MAX_AGE, githubStartUrl, safeNextPath } from "@/lib/auth-utils";

const cookie = (maxAge: number) =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/auth", maxAge }) as const;

/**
 * Start GitHub sign-in. The API runs the OAuth flow (state, PKCE) and sends the browser
 * back to /auth/callback with tokens in the URL fragment. The pending cookie proves this
 * browser asked for it, so a crafted callback link can't sign someone into another account.
 *
 * On a user's own domain the API can't return there, so the sign-in runs on notes.pphat.me
 * and the session is handed back (see lib/handoff.ts).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { env } = await getCloudflareContext({ async: true });
  const params = request.nextUrl.searchParams;
  const next = safeNextPath(params.get("next"));
  const host = request.headers.get("host");
  const secret = handoffSecret((env as { HANDOFF_SECRET?: unknown }).HANDOFF_SECRET);

  // 1. On a user's domain: remember this browser, then sign in on notes.pphat.me.
  if (isCustomHost(host)) {
    if (!secret) return NextResponse.redirect(new URL(`/login?${new URLSearchParams({ next, error: "github" })}`, request.url), 303);
    const nonce = newNonce();
    const start = new URL("/auth/github", `https://${DEFAULT_HOST}`);
    start.search = new URLSearchParams({ next, handoff: hostName(host), nonce }).toString();
    const res = NextResponse.redirect(start, 303);
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set(HANDOFF_NONCE_COOKIE, nonce, cookie(OAUTH_PENDING_MAX_AGE));
    return res;
  }

  // 2. On notes.pphat.me (or dev): sign in here, handing off afterwards if asked to.
  const handoffHost = hostName(params.get("handoff"));
  const nonce = params.get("nonce");
  const handoff = secret && handoffHost && isCustomHost(handoffHost) && isNonce(nonce) ? { host: handoffHost, nonce } : undefined;

  const callback = new URL("/auth/callback", request.nextUrl.origin).toString();
  const res = NextResponse.redirect(githubStartUrl(env.API_URL, callback), 303);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(OAUTH_PENDING_COOKIE, encodePending({ next, handoff }), cookie(OAUTH_PENDING_MAX_AGE));
  return res;
}
