import Link from "next/link";
import { signOutAction } from "@/app/(app)/actions";
import { Breadcrumbs } from "./breadcrumbs";
import { SignOutIcon } from "./icons";

/**
 * Masthead: the running head (where you are) on the left, the date and sign in/out on the
 * right, closed by a double rule. Creating things lives in the page tab (PageTab).
 */
export function SiteHeader({ guest, dateLabel }: { guest: boolean; dateLabel: string }) {
  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-3 border-b-[3px] border-double border-border-strong px-5 sm:px-8">
        <Breadcrumbs />

        <div className="ml-auto flex items-center gap-1.5">
          <span className="eyebrow mr-2 hidden md:inline-flex">{dateLabel}</span>
          {guest ? (
            <Link href="/login" prefetch={false} className="btn-secondary h-8 px-3 text-[13px]">
              Sign in
            </Link>
          ) : (
            <>
              <form action={signOutAction}>
                <button type="submit" className="btn-icon size-8" aria-label="Sign out" title="Sign out">
                  <SignOutIcon />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
