/**
 * GitHub sign-in on a user's own domain. The API only returns GitHub sign-ins to a fixed list
 * of addresses, so the sign-in runs on notes.pphat.me and the session is handed back:
 *
 *  1. <domain>/auth/github sets a nonce cookie on <domain> and sends the browser to
 *     notes.pphat.me/auth/github?handoff=<domain>&nonce=…
 *  2. After GitHub, notes.pphat.me checks the account owns <domain>, does NOT keep the
 *     session, and seals the token pair (with <domain>, the nonce and a one-minute expiry)
 *     into an AES-GCM blob: <domain>/auth/handoff#<blob>.
 *  3. <domain>/auth/handoff opens it with the same worker secret, and accepts it only on that
 *     host, before it expires, and in the browser holding the nonce cookie.
 *
 * Pure Web Crypto (no Next imports), so it can be unit-tested.
 */

export const HANDOFF_NONCE_COOKIE = "notes_handoff";
/** The sealed blob is good for this long after notes.pphat.me hands it over. */
export const HANDOFF_TTL_MS = 60_000;
/** Minimum secret length (characters). */
export const HANDOFF_SECRET_MIN = 32;

const NONCE_RE = /^[a-f0-9]{32}$/;

export interface HandoffPayload {
  accessToken: string;
  refreshToken: string;
  /** Host the session is for (the user's domain). */
  host: string;
  /** Matches the nonce cookie set on that host. */
  nonce: string;
  /** Path to open afterwards. */
  next: string;
  /** Expiry, ms since epoch. */
  exp: number;
}

export function newNonce(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isNonce(value: unknown): value is string {
  return typeof value === "string" && NONCE_RE.test(value);
}

/** The secret from env, or null when it's missing or too short (handoff off). */
export function handoffSecret(value: unknown): string | null {
  return typeof value === "string" && value.length >= HANDOFF_SECRET_MIN ? value : null;
}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function fromB64url(value: string): Uint8Array<ArrayBuffer> {
  const b = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function key(secret: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: new TextEncoder().encode("notes.pphat.me session handoff v1") },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Encrypt and authenticate the payload: `<iv>.<ciphertext>`, base64url. */
export async function sealHandoff(payload: HandoffPayload, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(payload));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(secret), data));
  return `${b64url(iv)}.${b64url(sealed)}`;
}

/**
 * Open a blob for `host` in the browser holding `nonce`. Null when it was tampered with, sealed
 * with another secret, is for another host or browser, has expired, or is malformed.
 */
export async function openHandoff(
  blob: unknown,
  secret: string,
  expect: { host: string; nonce: string | undefined },
  now: number = Date.now(),
): Promise<HandoffPayload | null> {
  if (typeof blob !== "string" || blob.length > 8192 || !isNonce(expect.nonce)) return null;
  const [ivPart, dataPart, extra] = blob.split(".");
  if (!ivPart || !dataPart || extra !== undefined) return null;
  let payload: HandoffPayload;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(ivPart) }, await key(secret), fromB64url(dataPart));
    payload = JSON.parse(new TextDecoder().decode(plain)) as HandoffPayload;
  } catch {
    return null;
  }
  if (
    typeof payload?.accessToken !== "string" ||
    typeof payload.refreshToken !== "string" ||
    typeof payload.next !== "string" ||
    typeof payload.exp !== "number"
  ) {
    return null;
  }
  if (payload.host !== expect.host || payload.nonce !== expect.nonce || now > payload.exp) return null;
  return payload;
}

/** The GitHub pending cookie: a plain next path, or JSON when the sign-in is for a user's domain. */
export interface PendingSignIn {
  next: string;
  handoff?: { host: string; nonce: string };
}

export function encodePending(p: PendingSignIn): string {
  return p.handoff ? JSON.stringify(p) : p.next;
}

export function decodePending(value: string): PendingSignIn {
  if (!value.startsWith("{")) return { next: value };
  try {
    const v = JSON.parse(value) as PendingSignIn;
    const h = v.handoff;
    if (typeof v.next !== "string") return { next: "/" };
    if (h && typeof h.host === "string" && isNonce(h.nonce)) return { next: v.next, handoff: { host: h.host, nonce: h.nonce } };
    return { next: v.next };
  } catch {
    return { next: "/" };
  }
}
