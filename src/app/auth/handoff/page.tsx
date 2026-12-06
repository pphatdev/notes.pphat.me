"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

const FAILED = "GitHub sign-in didn't finish. Please try again.";

// notes.pphat.me sends the sealed session in the URL fragment (never sent to servers or logs).
// Read it once; after replaceState() clears the address bar, keep serving the captured value.
let captured: string | null = null;
const subscribe = () => () => {};
function readHash(): string {
  const current = window.location.hash.slice(1);
  if (current) captured = current;
  return captured ?? "";
}

/** GitHub sign-in for a user's own domain lands here from notes.pphat.me (see lib/handoff.ts). */
export default function HandoffPage() {
  const blob = useSyncExternalStore(subscribe, readHash, () => null);
  const [error, setError] = useState<string | null>(null);
  const shownError = blob === "" ? FAILED : error;

  useEffect(() => {
    if (!blob) return;
    window.history.replaceState(null, "", window.location.pathname); // drop the blob from the URL
    void fetch("/auth/handoff/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blob }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { next?: unknown };
        if (!res.ok || typeof data.next !== "string") throw new Error();
        window.location.replace(data.next);
      })
      .catch(() => setError(FAILED));
  }, [blob]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      {shownError ? (
        <div className="text-center">
          <p className="text-on-surface-variant">{shownError}</p>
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
