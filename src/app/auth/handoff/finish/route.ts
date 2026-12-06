import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, safeNextPath } from "@/lib/auth-utils";
import { hostName, isCustomHost } from "@/lib/domain";
import { HANDOFF_NONCE_COOKIE, handoffSecret, openHandoff } from "@/lib/handoff";
import { signInWithTokens } from "@/lib/session";

const MAX_BODY = 16 * 1024;

/**
 * Finish GitHub sign-in on a user's own domain: /auth/handoff posts the sealed session that
 * notes.pphat.me sent. Accepted only on that domain, from this origin, before it expires and in
 * the browser holding the nonce cookie; signInWithTokens then re-checks the tokens and that
 * the account owns this domain before setting the cookies. See lib/handoff.ts.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const host = request.headers.get("host");
  const fail = (status: number) => {
    const res = NextResponse.json({ error: "Sign-in failed" }, { status, headers: { "Cache-Control": "no-store" } });
    res.cookies.delete({ name: HANDOFF_NONCE_COOKIE, path: "/auth" });
    return res;
  };

  if (!isCustomHost(host)) return fail(404);
  if (!isSameOrigin(request.headers.get("origin"), request.headers.get("sec-fetch-site"), host ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { env } = await getCloudflareContext({ async: true });
  const secret = handoffSecret((env as { HANDOFF_SECRET?: unknown }).HANDOFF_SECRET);
  if (!secret) return fail(503);

  const text = await request.text();
  if (!text || text.length > MAX_BODY) return fail(400);
  let blob: unknown;
  try {
    blob = (JSON.parse(text) as { blob?: unknown }).blob;
  } catch {
    return fail(400);
  }
  const payload = await openHandoff(blob, secret, { host: hostName(host), nonce: request.cookies.get(HANDOFF_NONCE_COOKIE)?.value });
  if (!payload) return fail(400);
  if (!(await signInWithTokens({ accessToken: payload.accessToken, refreshToken: payload.refreshToken }))) return fail(401);

  const res = NextResponse.json({ next: safeNextPath(payload.next) }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.delete({ name: HANDOFF_NONCE_COOKIE, path: "/auth" });
  return res;
}
