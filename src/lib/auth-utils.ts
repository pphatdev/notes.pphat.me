/** Pure helpers for the session layer (kept separate so they can be unit-tested). */

const FALLBACK_ACCESS_MAX_AGE = 14 * 60;
/** Drop the access cookie a little before the token expires, so we never send an expired one. */
const EXPIRY_MARGIN_SECONDS = 60;

/**
 * Only same-site relative paths are allowed as post-login / post-refresh targets.
 * Anything else (absolute URLs, protocol-relative `//host`, backslash tricks) falls back to "/".
 */
export function safeNextPath(input: unknown): string {
  if (typeof input !== "string" || !input.startsWith("/")) return "/";
  if (input.startsWith("//") || input.startsWith("/\\") || /[\r\n]/.test(input)) return "/";
  return input;
}

/**
 * Cookie max-age (seconds) for an access token, from its `exp` claim.
 * The signature is not checked here: the API verifies every request.
 */
export function accessTokenMaxAge(token: string, nowSeconds: number = Math.floor(Date.now() / 1000)): number {
  try {
    const payload = token.split(".")[1];
    if (!payload) return FALLBACK_ACCESS_MAX_AGE;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: unknown };
    if (typeof json.exp !== "number") return FALLBACK_ACCESS_MAX_AGE;
    return Math.max(0, json.exp - nowSeconds - EXPIRY_MARGIN_SECONDS);
  } catch {
    return FALLBACK_ACCESS_MAX_AGE;
  }
}
