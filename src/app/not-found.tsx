import Link from "next/link";
import { GradientTitle } from "@/components/gradient-title";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-lg flex-col justify-center px-6">
      <p className="type-mono mb-2 text-muted">404</p>
      <h1 className="type-display mb-2">
        <GradientTitle text="Not found" />
      </h1>
      <p className="mb-6 text-on-surface-variant">That page or note doesn’t exist.</p>
      <Link href="/" prefetch={false} className="btn-secondary self-start">
        Back to today
      </Link>
    </main>
  );
}
