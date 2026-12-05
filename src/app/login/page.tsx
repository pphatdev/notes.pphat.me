import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth-utils";
import { hasSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await hasSession()) redirect(next);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <p className="type-mono mb-2 text-muted">notes.pphat.me</p>
      <h1 className="type-display mb-2">Daily notes</h1>
      <p className="mb-8 text-on-surface-variant">Sign in with your pphat.me account.</p>
      <div className="card enter p-6">
        <LoginForm next={next} />
      </div>
    </main>
  );
}
