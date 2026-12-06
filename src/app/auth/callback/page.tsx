"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const MESSAGES: Record<string, string> = {
  access_denied: "You cancelled the GitHub sign-in.",
  invalid_state: "The sign-in link expired. Please try again.",
};
const FAILED = "GitHub sign-in failed. Please try again.";

// The API returns tokens in the URL fragment (never sent to servers or logs). Read it once;
// after replaceState() clears the address bar, keep serving the captured value.
let captured: string | null = null;
const subscribe = () => () => {};
function readHash(): string {
  const current = window.location.hash.slice(1);
  if (current) captured = current;
  return captured ?? "";
}

/** GitHub sign-in lands here; the tokens go to /auth/session, which sets httpOnly cookies. */
export default function AuthCallbackPage() {
  const hash = useSyncExternalStore(subscribe, readHash, () => null);
  const params = useMemo(() => new URLSearchParams(hash ?? ""), [hash]);
  const accessToken = params.get("accessToken");
  const refreshToken = params.get("refreshToken");
  const [requestError, setRequestError] = useState<string | null>(null);

  const fragmentError = hash !== null && !accessToken ? (MESSAGES[params.get("error") ?? ""] ?? FAILED) : null;
  const error = fragmentError ?? requestError;

  useEffect(() => {
    if (hash === null) return;
    window.history.replaceState(null, "", window.location.pathname); // drop tokens from the URL
    if (!accessToken) return;
    void fetch("/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, refreshToken }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { next?: unknown; error?: unknown };
        if (!res.ok || typeof data.next !== "string") throw new Error(res.status === 403 && typeof data.error === "string" ? data.error : FAILED);
        // Full navigation so the server renders the signed-in layout (and the import offer).
        window.location.replace(data.next);
      })
      .catch((err: unknown) => setRequestError(err instanceof Error && err.message ? err.message : FAILED));
  }, [hash, accessToken, refreshToken]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      {error ? (
        <div className="text-center">
          <p className="text-on-surface-variant">{error}</p>
          <Link href="/login" prefetch={false} className="mt-3 inline-block font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <p role="status" className="flex items-center gap-2 text-muted">
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Signing you in…
        </p>
      )}
    </main>
  );
}
