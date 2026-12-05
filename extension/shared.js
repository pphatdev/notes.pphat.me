// Where the new tab goes. Stored in chrome.storage.sync so it follows the browser profile.
export const DEFAULT_URL = "https://notes.pphat.me/";
const KEY = "startUrl";

/**
 * Only https pages, or plain http on this machine (for `pnpm dev`). Anything else
 * (javascript:, data:, file:, http on the network) is refused.
 * @param {string} value
 * @returns {string | null} the normalised URL, or null when not allowed
 */
export function normaliseUrl(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.hostname.endsWith(".localhost");
  if (url.protocol === "https:" || (url.protocol === "http:" && local)) return url.href;
  return null;
}

/** @returns {Promise<string>} */
export async function getStartUrl() {
  try {
    const stored = (await chrome.storage.sync.get(KEY))[KEY];
    return (typeof stored === "string" && normaliseUrl(stored)) || DEFAULT_URL;
  } catch {
    return DEFAULT_URL;
  }
}

/** @param {string | null} url  null resets to the default */
export async function setStartUrl(url) {
  if (url === null) await chrome.storage.sync.remove(KEY);
  else await chrome.storage.sync.set({ [KEY]: url });
}
