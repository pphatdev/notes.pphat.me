import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth-utils";
import { clearSession } from "@/lib/session";

/**
 * The API refused our token (logged out elsewhere, revoked, user removed).
 * Drop the local cookies and ask the user to sign in again. Local-only: the
 * user-initiated sign-out is a POST server action that also revokes at the API.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  await clearSession();
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, request.nextUrl.origin), 303);
}
