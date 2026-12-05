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

/** Cookie that marks a GitHub sign-in this browser started; holds the post-login path. */
export const OAUTH_PENDING_COOKIE = "notes_oauth";
/** Long enough to approve the app on GitHub, short enough not to linger. */
export const OAUTH_PENDING_MAX_AGE = 10 * 60;

/** API endpoint that starts GitHub sign-in and returns to `callbackUrl` (must be allowlisted by the API). */
export function githubStartUrl(apiUrl: string, callbackUrl: string): string {
  const url = new URL("/v1/api/auth/github", apiUrl);
  url.searchParams.set("return_to", callbackUrl);
  return url.toString();
}

/** Same-origin check for state-changing routes: the Origin header must match this host. */
export function isSameOrigin(origin: string | null, secFetchSite: string | null, host: string): boolean {
  if (!origin) return secFetchSite === "same-origin";
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
