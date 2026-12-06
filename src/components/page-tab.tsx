import Link from "next/link";
import { createNote, signOutAction } from "@/app/(app)/actions";
import { GuestNewNoteButton } from "./guest/guest-chrome";
import { GlobeIcon, LinkIcon, NotePenIcon, SignInIcon, SignOutIcon } from "./icons";

const ITEM =
  "group flex items-center rounded px-2.5 py-2 text-[13px] font-medium text-on-surface-variant transition-colors duration-120 ease-out hover:bg-primary/10 hover:text-primary focus-visible:outline-offset-0";

/**
 * Icon only until hovered or focused, then the label slides out beside it. Touch screens
 * can't hover, so there the dock stays icon-only (each item has an aria-label).
 */
function Label({ children }: { children: string }) {
  return (
    <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 ease-out group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr]">
      <span className="overflow-hidden">
        <span className="block pl-2 whitespace-nowrap">{children}</span>
      </span>
    </span>
  );
}

/**
 * The app's menu: a small dock fixed to the top-right corner. New bookmark, New note, then
 * sign in, or (signed in) your domain and sign out.
 */
export function PageTab({ guest }: { guest: boolean }) {
  return (
    <nav
      aria-label="Menu"
      className="fixed top-3 right-3 z-40 flex items-center gap-0.5 rounded-[10px] border border-border-strong bg-surface-lowest/90 p-1 shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25)] backdrop-blur-md sm:top-4 sm:right-4"
    >
      <Link
        href="/links?focus=link"
        prefetch={false}
        className={ITEM}
        aria-label="New bookmark"
      >
        <LinkIcon className="shrink-0" />
        <Label>New bookmark</Label>
      </Link>
      {guest ? (
        <GuestNewNoteButton className={ITEM} ariaLabel="New note">
          <NotePenIcon className="shrink-0" />
          <Label>New note</Label>
        </GuestNewNoteButton>
      ) : (
        <form action={createNote}>
          <button type="submit" className={ITEM} aria-label="New note">
            <NotePenIcon className="shrink-0" />
            <Label>New note</Label>
          </button>
        </form>
      )}

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border-strong" />

      {guest ? (
        <Link
          href="/login"
          prefetch={false}
          className={ITEM}
          aria-label="Sign in"
        >
          <SignInIcon className="shrink-0" />
          <Label>Sign in</Label>
        </Link>
      ) : (
        <>
          <Link href="/domain" prefetch={false} className={ITEM} aria-label="Your domain">
            <GlobeIcon className="shrink-0" />
            <Label>Your domain</Label>
          </Link>
          <form action={signOutAction}>
            <button type="submit" className={ITEM} aria-label="Sign out">
              <SignOutIcon className="shrink-0" />
              <Label>Sign out</Label>
            </button>
          </form>
        </>
      )}
    </nav>
  );
}
