import Link from "next/link";
import { createNote, signOutAction } from "@/app/(app)/actions";
import { GuestNewNoteButton } from "./guest/guest-chrome";
import { LinkIcon, NotePenIcon, SignOutIcon } from "./icons";
import { Logo } from "./logo";

/**
 * Floating pill header in the pphat.me style: logo on the left; Add link /
 * New note and sign in or out on the right.
 */
export function SiteHeader({ guest }: { guest: boolean }) {
  return (
    <header className="mx-auto max-w-5xl">
      <div className="glass flex items-center gap-2 rounded-full py-1.5 pr-1.5 pl-3 sm:gap-3">
        <Link href="/" prefetch={false} className="flex shrink-0 items-center gap-2 rounded-full pr-2" aria-label="Index home">
          <Logo size={30} />
          <span className="text-[17px] font-semibold tracking-tight">Index</span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/links?focus=link" prefetch={false} className="btn-secondary px-2.5 sm:px-3.5" title="Add link  L" aria-label="Add link">
            <LinkIcon />
            <span className="hidden lg:inline">Add link</span>
          </Link>
          {guest ? (
            <>
              <GuestNewNoteButton />
              <Link href="/login" prefetch={false} className="btn-secondary">
                Sign in
              </Link>
            </>
          ) : (
            <>
              <form action={createNote}>
                <button type="submit" className="btn-primary" title="New note">
                  <NotePenIcon />
                  <span className="hidden sm:inline">New note</span>
                </button>
              </form>
              <form action={signOutAction}>
                <button type="submit" className="btn-icon size-9" aria-label="Sign out" title="Sign out">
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
