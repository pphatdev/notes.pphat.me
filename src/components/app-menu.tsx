import Link from "next/link";
import { createNote, signOutAction } from "@/app/(app)/actions";
import { GuestNewNoteButton } from "./guest/guest-chrome";
import { ArrowUpRightIcon, GlobeIcon, LinkIcon, NotePenIcon, SignInIcon, SignOutIcon } from "./icons";

/** Compact outlined button, shared with the footer's shortcut buttons. */
export const MENU_BUTTON =
  "inline-flex h-8 items-center gap-2 rounded-sm border border-border-subtle px-2.5 type-label text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong hover:bg-surface-low hover:text-on-surface";

const ICON = "size-3.5 shrink-0";

/**
 * The app's menu, in the footer: New note, the extension, then sign in, or (signed in)
 * your domain and sign out. New bookmark is only listed on phones: elsewhere the footer's
 * L shortcut button does the same.
 */
export function AppMenu({ guest }: { guest: boolean }) {
  return (
    <nav aria-label="Menu" className="flex flex-wrap gap-2">
      <Link href="/links?focus=link" prefetch={false} className={`${MENU_BUTTON} sm:hidden`}>
        <LinkIcon className={ICON} />
        New bookmark
      </Link>
      {guest ? (
        <GuestNewNoteButton className={MENU_BUTTON}>
          <NotePenIcon className={ICON} />
          New note
        </GuestNewNoteButton>
      ) : (
        <form action={createNote}>
          <button type="submit" className={MENU_BUTTON}>
            <NotePenIcon className={ICON} />
            New note
          </button>
        </form>
      )}
      <Link href="/extension" prefetch={false} className={MENU_BUTTON}>
        <ArrowUpRightIcon className={ICON} />
        New tab extension
      </Link>
      {guest ? (
        <Link href="/login" prefetch={false} className={MENU_BUTTON}>
          <SignInIcon className={ICON} />
          Sign in
        </Link>
      ) : (
        <>
          <Link href="/domain" prefetch={false} className={MENU_BUTTON}>
            <GlobeIcon className={ICON} />
            Your domain
          </Link>
          <form action={signOutAction}>
            <button type="submit" className={MENU_BUTTON}>
              <SignOutIcon className={ICON} />
              Sign out
            </button>
          </form>
        </>
      )}
    </nav>
  );
}
