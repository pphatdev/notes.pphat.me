import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="mb-2 text-lg font-semibold">Not found</h1>
      <p className="mb-4 text-sm text-muted">That page or note doesn’t exist.</p>
      <Link href="/" prefetch={false} className="text-accent">
        Back to today
      </Link>
    </main>
  );
}
