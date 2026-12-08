// @ts-check
/**
 * Security headers for every response (wired in next.config.ts).
 *
 * The browser only ever talks to this origin: the API is called server-side,
 * so connect-src stays 'self'. Next's bootstrap is inline and the app does not
 * use nonces, so script-src needs 'unsafe-inline' (same trade-off as the blog).
 */

/** @param {{ dev?: boolean }} [options] */
export function contentSecurityPolicy({ dev = false } = {}) {
  const directives = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    // pphat.me hosts the tech-stack logos; uploaded link icons live in a public GitHub
    // assets repo (raw.githubusercontent.com serves them with nosniff + a sandbox CSP).
    "img-src": ["'self'", "data:", "https://pphat.me", "https://raw.githubusercontent.com"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(dev ? ["ws:"] : [])],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // The search bar's "Google" button submits the query to Google search.
    "form-action": ["'self'", "https://www.google.com"],
    "manifest-src": ["'self'"],
  };
  const policy = Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
  return dev ? policy : `${policy}; upgrade-insecure-requests`;
}

/** @param {{ dev?: boolean }} [options] */
export function securityHeaders({ dev = false } = {}) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev }) },
    ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "same-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    // Private data: never let a shared cache keep a page.
    { key: "Cache-Control", value: "private, no-store" },
  ];
}
