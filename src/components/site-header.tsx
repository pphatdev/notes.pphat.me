import Link from "next/link";
import { createNote, signOutAction } from "@/app/(app)/actions";
import { LinkIcon, NotebookIcon, NotePenIcon, SignOutIcon } from "./icons";

/**
 * Top bar: Index mark + today's date on the left; Add link / New note on the right.
 */
export function SiteHeader({ dateLabel }: { dateLabel: string }) {
  return (
    <header className="flex items-center gap-3 py-4 sm:py-5">
      <Link href="/" prefetch={false} className="flex items-center gap-3 rounded-lg" aria-label="Index home">
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-on-primary">
          <NotebookIcon className="size-[18px]" />
        </span>
        <span className="font-serif text-[28px] leading-none tracking-[-0.3px]">Index</span>
      </Link>
      <span className="type-mono mt-1.5 hidden text-muted sm:inline">{dateLabel}</span>

      <div className="ml-auto flex items-center gap-2">
        <Link href="/links?focus=link" prefetch={false} className="btn-secondary" title="Add link  L">
          <LinkIcon />
          <span className="hidden sm:inline">Add link</span>
        </Link>
        <form action={createNote}>
          <button type="submit" className="btn-primary" title="New note">
            <NotePenIcon />
            <span className="hidden sm:inline">New note</span>
          </button>
        </form>
        <form action={signOutAction}>
          <button type="submit" className="btn-icon" aria-label="Sign out" title="Sign out">
            <SignOutIcon />
          </button>
        </form>
      </div>
    </header>
  );
}
