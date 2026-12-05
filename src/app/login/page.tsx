import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GradientTitle } from "@/components/gradient-title";
import { Logo } from "@/components/logo";
import { safeNextPath } from "@/lib/auth-utils";
import { hasSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await hasSession()) redirect(next);

  return (
    <main className="relative isolate mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <div aria-hidden="true" className="grid-backdrop fixed top-[10dvh]" />
      <div className="mb-6 flex items-center gap-2">
        <Logo size={36} />
        <span className="type-mono text-muted">notes.pphat.me</span>
      </div>
      <h1 className="type-display mb-2">
        <GradientTitle text="Daily notes" />
      </h1>
      <p className="mb-8 text-on-surface-variant">Sign in with your pphat.me account.</p>
      <div className="card enter rounded-[28px] p-6">
        <LoginForm next={next} />
      </div>
      <p className="type-body-sm mt-6 text-center text-on-surface-variant">
        No account?{" "}
        <Link href="/" prefetch={false} className="font-medium text-primary hover:underline">
          Use it without signing in
        </Link>
        <br />
        Your notes, tasks and links stay in this browser.
      </p>
    </main>
  );
}
