/**
 * Custom domains. Everyone uses notes.pphat.me; a signed-in user can add a domain of their
 * own (e.g. notes.example.com) that CNAMEs to us through Cloudflare for SaaS. On a custom
 * domain only its owner can sign in, and only with email (GitHub returns to a fixed list
 * of addresses).
 */

export const DEFAULT_HOST = "notes.pphat.me";

/** `Host` header value without the port, lowercased. */
export function hostName(host: string | null | undefined): string {
  const h = (host ?? "").trim().toLowerCase();
  if (h.startsWith("[")) return h.slice(0, h.indexOf("]") + 1);
  return h.replace(/:\d+$/, "");
}

/** Whether a request came in on a user's own domain rather than one of ours. */
export function isCustomHost(host: string | null | undefined): boolean {
  const h = hostName(host);
  if (!h) return false;
  if (h === DEFAULT_HOST || h.endsWith(".workers.dev")) return false;
  if (h === "localhost" || h.endsWith(".localhost") || h === "127.0.0.1" || h === "[::1]") return false;
  return true;
}

/** What a user typed ("https://Notes.Example.com/") → "notes.example.com"; the API validates the rest. */
export function normaliseDomainInput(value: string): string {
  const v = value.trim().toLowerCase();
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(v) ? v : `https://${v}`).hostname.replace(/\.$/, "");
  } catch {
    return v;
  }
}
