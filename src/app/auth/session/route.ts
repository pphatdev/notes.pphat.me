import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_PENDING_COOKIE, isSameOrigin, safeNextPath } from "@/lib/auth-utils";
import { HANDOFF_TTL_MS, decodePending, handoffSecret, sealHandoff } from "@/lib/handoff";
import { confirmTokensForHost, signInWithTokens } from "@/lib/session";

const MAX_BODY = 16 * 1024;

/**
 * Finish GitHub sign-in: /auth/callback posts the fragment's tokens here. Accepted only from
 * this origin and only while a sign-in started by this browser is pending; the tokens are
 * confirmed with the API before they become httpOnly cookies.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const fail = (status: number) => {
    const res = NextResponse.json({ error: "Sign-in failed" }, { status, headers: { "Cache-Control": "no-store" } });
    res.cookies.delete({ name: OAUTH_PENDING_COOKIE, path: "/auth" });
    return res;
  };

  if (!isSameOrigin(request.headers.get("origin"), request.headers.get("sec-fetch-site"), request.nextUrl.host)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const pending = request.cookies.get(OAUTH_PENDING_COOKIE)?.value;
  if (pending === undefined) return fail(400);

  const text = await request.text();
  if (!text || text.length > MAX_BODY) return fail(400);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400);
  }
  const { next: rawNext, handoff } = decodePending(pending);
  const next = safeNextPath(rawNext);

  // Sign-in for a user's own domain: hand the session over instead of keeping it here.
  if (handoff) {
    const { env } = await getCloudflareContext({ async: true });
    const secret = handoffSecret((env as { HANDOFF_SECRET?: unknown }).HANDOFF_SECRET);
    const tokens = secret ? await confirmTokensForHost(body, handoff.host) : null;
    if (!secret || !tokens) {
      // `notOwner` lets the callback page offer this account notes.pphat.me instead.
      const res = NextResponse.json(
        {
          error: `${handoff.host} is private to the account that added it, and this GitHub account isn't that one. Your own notes are on notes.pphat.me.`,
          notOwner: { host: handoff.host, next },
        },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
      res.cookies.delete({ name: OAUTH_PENDING_COOKIE, path: "/auth" });
      return res;
    }
    const blob = await sealHandoff({ ...tokens, host: handoff.host, nonce: handoff.nonce, next, exp: Date.now() + HANDOFF_TTL_MS }, secret);
    const res = NextResponse.json({ next: `https://${handoff.host}/auth/handoff#${blob}` }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.delete({ name: OAUTH_PENDING_COOKIE, path: "/auth" });
    return res;
  }

  if (!(await signInWithTokens(body))) return fail(401);

  const res = NextResponse.json({ next }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.delete({ name: OAUTH_PENDING_COOKIE, path: "/auth" });
  return res;
}
