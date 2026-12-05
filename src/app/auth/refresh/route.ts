import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth-utils";
import { refreshSession } from "@/lib/session";

/**
 * The single place a page render gets a fresh access token: server components
 * redirect here when it is missing, and we send the user straight back.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const target = (await refreshSession()) ? next : `/login?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(new URL(target, request.nextUrl.origin), 303);
}
