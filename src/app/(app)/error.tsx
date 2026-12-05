"use client";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="card mx-auto max-w-lg space-y-3 p-6">
      <h1 className="type-headline">Something went wrong</h1>
      <p className="text-on-surface-variant">
        {error.digest ? (
          <>
            The request failed. Reference <span className="type-mono">{error.digest}</span>.
          </>
        ) : (
          error.message
        )}
      </p>
      <button type="button" onClick={reset} className="btn-primary">
        Try again
      </button>
    </main>
  );
}
