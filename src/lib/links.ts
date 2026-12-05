/** Display helpers for quick links. */

/**
 * The URL to put in an href: only absolute http(s) URLs, else null.
 * The API already refuses other schemes; this keeps a bad row from ever
 * becoming a `javascript:` link.
 */
export function safeHref(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Host without a leading "www.", e.g. "hono.dev". */
export function linkDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Title to show: the saved title, else the domain plus path. */
export function linkDisplayTitle(link: { title: string; url: string }): string {
  if (link.title.trim()) return link.title.trim();
  try {
    const u = new URL(link.url);
    const path = u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "");
    return `${u.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return link.url;
  }
}

/**
 * Accept what people paste: "hono.dev/docs" becomes "https://hono.dev/docs".
 * Returns null when the result still isn't an http(s) URL.
 */
export function normalizeLinkInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const href = safeHref(withScheme);
  if (!href) return null;
  return new URL(href).hostname.includes(".") || new URL(href).hostname === "localhost" ? href : null;
}
