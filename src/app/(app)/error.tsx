"use client";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="py-10">
      <h1 className="mb-2 text-lg font-semibold">Something went wrong</h1>
      <p className="mb-4 text-sm text-muted">
        {error.digest ? `The request failed (ref ${error.digest}).` : error.message}
      </p>
      <button type="button" onClick={reset} className="btn-primary text-sm">
        Try again
      </button>
    </main>
  );
}
