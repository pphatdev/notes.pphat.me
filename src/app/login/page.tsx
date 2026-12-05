import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { GradientTitle } from "@/components/gradient-title";
import { GitHubIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { safeNextPath } from "@/lib/auth-utils";
import { isCustomHost } from "@/lib/domain";
import { hasSession } from "@/lib/session";
import { LoginForm } from "./login-form";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Sign in", robots: PRIVATE_ROBOTS };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await hasSession()) redirect(next);
  // On a user's own domain: email only (see lib/domain.ts).
  const customHost = isCustomHost((await headers()).get("host"));

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-12">
      {/* Auth card: a raised body sitting in a muted shell whose bottom strip holds the secondary action. */}
      <div className="enter w-full max-w-[400px] rounded-md border border-border-subtle bg-surface-low shadow-[0_24px_48px_-12px_rgb(0_0_0/0.18),0_4px_12px_-4px_rgb(0_0_0/0.08)]">
        <div className="-m-px rounded-md border border-border-subtle bg-surface-lowest px-8 py-9 shadow-[0_1px_2px_rgb(0_0_0/0.06)] sm:px-10">
          <div className="mb-8 text-center">
            <Link href="/" prefetch={false} className="mx-auto mb-5 inline-flex rounded" aria-label="Index home">
              <Logo size={36} />
            </Link>
            <h1 className="type-headline">
              Sign in to <GradientTitle text="Daily notes" />
            </h1>
            <p className="mt-1.5 text-[13px] leading-5 text-on-surface-variant">Welcome back! Please sign in to continue</p>
          </div>
          {customHost ? (
            <p
              role={params.error === "github" ? "alert" : undefined}
              className="mb-6 rounded border border-border-subtle bg-surface-low px-3 py-2 text-[13px] leading-5 text-on-surface-variant"
            >
              On your own domain, sign in with email. GitHub sign-in works on{" "}
              <a href="https://notes.pphat.me/login" className="font-medium text-primary hover:underline">
                notes.pphat.me
              </a>
              .
            </p>
          ) : (
            <>
              <a
                href={`/auth/github?${new URLSearchParams({ next })}`}
                className="flex h-10 w-full items-center justify-center gap-2.5 rounded border border-border-subtle bg-surface-lowest text-[14px] font-medium text-on-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-colors duration-120 ease-out hover:bg-surface-low"
              >
                <GitHubIcon />
                Continue with GitHub
              </a>

              <div className="my-6 flex items-center gap-4 text-[13px] text-muted" aria-hidden="true">
                <span className="h-px flex-1 bg-border-subtle" />
                or
                <span className="h-px flex-1 bg-border-subtle" />
              </div>
            </>
          )}

          <LoginForm next={next} />
        </div>

        <div className="px-8 py-4 text-center text-[13px] leading-5 text-on-surface-variant">
          No account?{" "}
          <Link href="/" prefetch={false} className="font-medium text-primary hover:underline">
            Continue without one
          </Link>
          <p className="mt-0.5 text-[12px] text-muted">Notes, tasks and bookmarks stay in this browser.</p>
        </div>
      </div>
    </main>
  );
}
