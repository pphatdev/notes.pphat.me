import { NextResponse } from "next/server";
import { ICON_TYPES, iconHost, monogramSvg } from "@/lib/favicon";
import { hasSession } from "@/lib/session";

const UPSTREAM = "https://icons.duckduckgo.com/ip3/";
const MAX_BYTES = 100 * 1024;
const TIMEOUT_MS = 3000;
const WEEK = 60 * 60 * 24 * 7;

/**
 * Site icon for a saved link. Fetched server-side so the page keeps img-src 'self'
 * and the icon service only ever sees a bare hostname, never the user's IP, cookies or URLs.
 * Signed-in users only (not an open proxy). Falls back to a letter tile.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ host: string }> }): Promise<Response> {
  if (!(await hasSession())) return new NextResponse(null, { status: 401 });
  const raw = (await params).host;
  let host: string | null;
  try {
    host = iconHost(decodeURIComponent(raw));
  } catch {
    host = null; // malformed %-escape
  }
  if (!host) return new NextResponse(null, { status: 400 });

  try {
    const upstream = await fetch(`${UPSTREAM}${host}.ico`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const type = (upstream.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (upstream.ok && ICON_TYPES.has(type)) {
      const body = await upstream.arrayBuffer();
      if (body.byteLength > 0 && body.byteLength <= MAX_BYTES) return icon(body, type);
    }
  } catch {
    // Timeout or network error: fall through to the letter tile.
  }
  return icon(monogramSvg(host), "image/svg+xml");
}

function icon(body: BodyInit, type: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": type,
      // Opened directly, the response can't run anything.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": `private, max-age=${WEEK}`,
    },
  });
}
