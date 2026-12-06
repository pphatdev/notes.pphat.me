"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const MESSAGES: Record<string, string> = {
  access_denied: "You cancelled the GitHub sign-in.",
  invalid_state: "The sign-in link expired. Please try again.",
};
const FAILED = "GitHub sign-in failed. Please try again.";

/** A GitHub account turned away from someone else's custom domain (see /auth/session). */
interface NotOwner {
  host: string;
  next: string;
}

function parseNotOwner(value: unknown): NotOwner | null {
  if (typeof value !== "object" || value === null) return null;
  const { host, next } = value as Record<string, unknown>;
  if (typeof host !== "string" || !/^[a-z0-9.-]+$/.test(host) || typeof next !== "string" || !next.startsWith("/")) return null;
  return { host, next };
}

class SignInError extends Error {
  constructor(
    message: string,
    readonly notOwner: NotOwner | null,
  ) {
    super(message);
  }
}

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
  const [notOwner, setNotOwner] = useState<NotOwner | null>(null);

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
        const data = (await res.json().catch(() => ({}))) as { next?: unknown; error?: unknown; notOwner?: unknown };
        if (!res.ok || typeof data.next !== "string") {
          const forbidden = res.status === 403 && typeof data.error === "string";
          throw new SignInError(forbidden ? (data.error as string) : FAILED, forbidden ? parseNotOwner(data.notOwner) : null);
        }
        // Full navigation so the server renders the signed-in layout (and the import offer).
        window.location.replace(data.next);
      })
      .catch((err: unknown) => {
        setRequestError(err instanceof Error && err.message ? err.message : FAILED);
        if (err instanceof SignInError) setNotOwner(err.notOwner);
      });
  }, [hash, accessToken, refreshToken]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      {error ? (
        <div className="text-center">
          <p className="text-on-surface-variant">{error}</p>
          {notOwner ? (
            // This page is on notes.pphat.me and GitHub is already authorised, so one click signs in here.
            <div className="mt-3 flex flex-col items-center gap-2">
              <a href={`/auth/github?${new URLSearchParams({ next: notOwner.next })}`} className="font-medium text-primary hover:underline">
                Continue on notes.pphat.me
              </a>
              <a href={`https://${notOwner.host}/login`} className="text-[13px] text-muted hover:underline">
                Back to {notOwner.host}
              </a>
            </div>
          ) : (
            <Link href="/login" prefetch={false} className="mt-3 inline-block font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          )}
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
