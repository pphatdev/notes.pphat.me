/** Site icons for quick links, served same-origin by /favicons/[host]. */

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/**
 * A public hostname we are willing to look up an icon for, lowercased, or null.
 * Only dotted DNS names: no IP literals, ports, userinfo or single-label hosts.
 */
export function iconHost(value: string): string | null {
  const host = value.trim().toLowerCase().replace(/\.$/, "");
  if (!host || host.length > 253) return null;
  const labels = host.split(".");
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return null;
  if (/^\d+$/.test(labels.at(-1)!)) return null; // 1.2.3.4
  return host;
}

/** Same-origin icon URL for a saved link, or null when the URL has no usable host. */
export function faviconSrc(url: string): string | null {
  try {
    const host = iconHost(new URL(url).hostname);
    return host ? `/favicons/${host}` : null;
  } catch {
    return null;
  }
}

/** Raster formats we pass through. SVG is excluded: same-origin SVG can carry script. */
export const ICON_TYPES = new Set([
  "image/png",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/gif",
  "image/jpeg",
  "image/webp",
]);

/** Letter tile used when a site has no icon. `host` must come from iconHost (so [a-z0-9.-] only). */
export function monogramSvg(host: string): string {
  const letter = host.replace(/^www\./, "").charAt(0).toUpperCase() || "?";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#037D5A" fill-opacity=".1"/><text x="16" y="22" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="#037D5A">${letter}</text></svg>`;
}
