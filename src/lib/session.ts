import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, AuthRequiredError, REFRESH_COOKIE, apiFetch } from "./api";
import { accessTokenMaxAge } from "./auth-utils";
import { hostName, isCustomHost } from "./domain";
import { notesDomainOrNullSchema, tokenPairSchema } from "./schemas";

/**
 * Session lifecycle. The API rotates refresh tokens and revokes the whole
 * session if one is ever presented twice, so a refresh must never run twice
 * concurrently. Rules that keep it that way:
 *  - Server components NEVER refresh. They redirect to /auth/refresh (one request).
 *  - Server actions may refresh (Next runs a client's actions one at a time).
 *  - Links use prefetch={false}, so background prefetches can't trigger a redirect race.
 */

const REFRESH_MAX_AGE = 60 * 60 * 24 * 30; // matches the API's 30-day refresh TTL
const API_REFRESH_COOKIE = "refreshToken"; // cookie name the API reads on /auth/refresh and /auth/logout

const cookieBase = () =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" }) as const;

async function storeTokens(body: unknown): Promise<void> {
  const { accessToken, refreshToken } = tokenPairSchema.parse(body);
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, accessToken, { ...cookieBase(), maxAge: accessTokenMaxAge(accessToken) });
  jar.set(REFRESH_COOKIE, refreshToken, { ...cookieBase(), maxAge: REFRESH_MAX_AGE });
}

/** Shown when the API can't be reached at all (network error, not an error response). */
export const API_UNREACHABLE_ERROR = "Couldn't reach the sign-in service. Try again in a moment.";

/** Shown when someone signs in on a custom domain that isn't theirs. */
export const NOT_DOMAIN_OWNER_ERROR = "This address is private to the account that added it. Your notes are on notes.pphat.me.";

/**
 * On a user's own domain, only its owner may sign in: otherwise whoever controls that
 * domain's DNS could later point it elsewhere and collect other people's sessions.
 * Always true on our own hosts.
 */
async function mayUseThisHost(accessToken: string): Promise<boolean> {
  return ownsHost(accessToken, (await headers()).get("host"));
}

/** Whether the token's account owns `host` (always true for our own hosts). */
async function ownsHost(accessToken: string, host: string | null): Promise<boolean> {
  if (!isCustomHost(host)) return true;
  const res = await apiFetch("/notes-domain", { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return false;
  const domain = notesDomainOrNullSchema.safeParse(await res.json().catch(() => undefined));
  return domain.success && domain.data?.hostname === hostName(host);
}

/** Revoke a refresh token we decided not to keep (best effort). */
async function revoke(refreshToken: string): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST", headers: { Cookie: `${API_REFRESH_COOKIE}=${refreshToken}` } }).catch(() => undefined);
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  return jar.has(ACCESS_COOKIE) || jar.has(REFRESH_COOKIE);
}

/**
 * Email + password sign-in against api.pphat.me. Returns an error message, or null on success.
 * Only callable where cookies can be set (server action / route handler).
 */
export async function signIn(email: string, password: string): Promise<string | null> {
  let res: Response;
  try {
    res = await apiFetch("/auth/email/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    // The API is down or unreachable (locally: `npm run dev` in api.pphat.me isn't running).
    return API_UNREACHABLE_ERROR;
  }
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  if (!res.ok) {
    if (res.status === 429) return "Too many attempts. Wait a minute and try again.";
    return typeof body?.error === "string" ? body.error : "Sign-in failed. Try again.";
  }
  const tokens = tokenPairSchema.safeParse(body);
  if (!tokens.success) return "Sign-in failed. Try again.";
  if (!(await mayUseThisHost(tokens.data.accessToken))) {
    await revoke(tokens.data.refreshToken);
    return NOT_DOMAIN_OWNER_ERROR;
  }
  await storeTokens(tokens.data);
  return null;
}

/**
 * Finish an OAuth sign-in (GitHub): confirm the tokens from the callback fragment with
 * `/auth/me`, so forged or foreign tokens are refused, then store them. Returns false if
 * the API rejects them. Only callable where cookies can be set (route handler).
 */
export async function signInWithTokens(tokens: unknown): Promise<boolean> {
  const parsed = tokenPairSchema.safeParse(tokens);
  if (!parsed.success) return false;
  const res = await apiFetch("/auth/me", { headers: { Authorization: `Bearer ${parsed.data.accessToken}` } });
  if (!res.ok) return false;
  if (!(await mayUseThisHost(parsed.data.accessToken))) {
    await revoke(parsed.data.refreshToken);
    return false;
  }
  await storeTokens(parsed.data);
  return true;
}

/**
 * GitHub sign-in for a user's own domain, finishing on notes.pphat.me: confirm the tokens and
 * that the account owns `host`, without storing them here (they're handed to `host`). On
 * failure the session is revoked. Returns the confirmed pair, or null.
 */
export async function confirmTokensForHost(tokens: unknown, host: string): Promise<{ accessToken: string; refreshToken: string } | null> {
  const parsed = tokenPairSchema.safeParse(tokens);
  if (!parsed.success) return null;
  const res = await apiFetch("/auth/me", { headers: { Authorization: `Bearer ${parsed.data.accessToken}` } });
  if (!res.ok) return null;
  if (!isCustomHost(host) || !(await ownsHost(parsed.data.accessToken, host))) {
    await revoke(parsed.data.refreshToken);
    return null;
  }
  return parsed.data;
}

/**
 * Exchange the refresh cookie for a new token pair. Returns false (and clears
 * the session) if there is no refresh token or the API refuses it.
 * Only callable where cookies can be set (server action / route handler).
 */
export async function refreshSession(): Promise<boolean> {
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return false;

  const res = await apiFetch("/auth/refresh", {
    method: "POST",
    headers: { Cookie: `${API_REFRESH_COOKIE}=${refreshToken}` },
  });
  if (!res.ok) {
    await clearSession();
    return false;
  }
  await storeTokens(await res.json());
  return true;
}

/**
 * Revoke the refresh token at the API (best effort) and clear local cookies.
 */
export async function signOut(): Promise<void> {
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (refreshToken) await revoke(refreshToken);
  await clearSession();
}

/**
 * For server components: run `load`; if the access token is missing, bounce
 * through /auth/refresh and come back to `currentPath`; if the API rejected
 * it, the session is dead → sign in again.
 */
export async function loadWithSession<T>(currentPath: string, load: () => Promise<T>): Promise<T> {
  let reason: "missing" | "rejected";
  try {
    return await load();
  } catch (err) {
    if (!(err instanceof AuthRequiredError)) throw err;
    reason = err.reason;
  }
  if (reason === "missing") redirect(`/auth/refresh?next=${encodeURIComponent(currentPath)}`);
  redirect(`/auth/signout?next=${encodeURIComponent(currentPath)}`);
}

/**
 * For server actions: run `fn`; if the access token is missing, refresh once
 * and retry. Any other auth failure sends the user to sign in.
 */
export async function runWithSession<T>(fn: () => Promise<T>): Promise<T> {
  let reason: "missing" | "rejected";
  try {
    return await fn();
  } catch (err) {
    if (!(err instanceof AuthRequiredError)) throw err;
    reason = err.reason;
  }
  if (reason === "missing" && (await refreshSession())) return fn();
  await clearSession();
  redirect("/login");
}
