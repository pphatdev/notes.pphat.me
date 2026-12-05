import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_PENDING_COOKIE, isSameOrigin, safeNextPath } from "@/lib/auth-utils";
import { signInWithTokens } from "@/lib/session";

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
  if (!(await signInWithTokens(body))) return fail(401);

  const res = NextResponse.json({ next: safeNextPath(pending) }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.delete({ name: OAUTH_PENDING_COOKIE, path: "/auth" });
  return res;
}
