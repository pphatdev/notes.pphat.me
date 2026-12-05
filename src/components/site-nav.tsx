"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { signOutAction } from "@/app/(app)/actions";
import { folderStyle, type FolderColor } from "@/lib/folders";
import { linkCategories } from "@/lib/guest/data";
import { useGuestData } from "@/lib/guest/store";
import { CalendarCheckIcon, FolderIcon, HomeIcon, LinkIcon, NotebookIcon, SearchIcon, SignOutIcon } from "./icons";
import { Logo } from "./logo";

export interface SidebarFolder {
  name: string;
  count: number;
  color: FolderColor | null;
}

const PAGES = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/today", label: "Today", icon: CalendarCheckIcon },
  { href: "/notes", label: "Notes", icon: NotebookIcon },
  { href: "/links", label: "Links", icon: LinkIcon },
] as const;

const ITEM =
  "flex h-8 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] text-on-surface-variant transition-colors duration-120 ease-out hover:bg-on-surface/5 hover:text-on-surface aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-primary";
const GROUP = "mb-1.5 px-2.5 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase";

/**
 * Handbook-style sidebar: brand, search, the app's pages, link folders and the account.
 * Signed-out folders come from this browser's storage; signed-in ones from the layout.
 */
export function SiteSidebar({ guest, folders }: { guest: boolean; folders: SidebarFolder[] | null }) {
  const pathname = usePathname();
  const category = useSearchParams().get("category");
  const guestData = useGuestData();
  const list = guest ? (guestData ? linkCategories(guestData) : []) : (folders ?? []);
  const linksTotal = list.reduce((n, f) => n + f.count, 0);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href)) && !(href === "/links" && category);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center px-4">
        <Link href="/" prefetch={false} className="flex items-center gap-2 rounded-[8px]" aria-label="Index home">
          <Logo size={26} />
          <span className="text-[16px] font-semibold tracking-tight">Index</span>
        </Link>
      </div>

      <div className="px-3 pb-2">
        <Link
          href="/search"
          prefetch={false}
          className="flex h-9 items-center gap-2 rounded-[8px] border border-border-subtle bg-surface-lowest px-2.5 text-[13px] text-muted transition-colors duration-120 ease-out hover:border-border-strong hover:text-on-surface-variant"
        >
          <SearchIcon className="size-3.5" />
          Search
          <kbd className="ml-auto [@media(hover:none)]:hidden">⌘K</kbd>
        </Link>
      </div>

      <nav aria-label="Sections" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-3">
        <div>
          <p className={GROUP}>Workspace</p>
          <ul className="space-y-0.5">
            {PAGES.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className={ITEM} aria-current={isActive(href) ? "page" : undefined}>
                  <Icon className="shrink-0" />
                  {label}
                  {href === "/links" && linksTotal ? <span className="type-mono ml-auto text-muted">{linksTotal}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {list.length ? (
          <div>
            <p className={GROUP}>Folders</p>
            <ul className="space-y-0.5">
              {list.map((f) => (
                <li key={f.name}>
                  <Link
                    href={`/links?${new URLSearchParams({ category: f.name })}`}
                    prefetch={false}
                    className={ITEM}
                    aria-current={pathname === "/links" && category === f.name ? "page" : undefined}
                  >
                    <FolderIcon className={`shrink-0 ${folderStyle(f.color).icon}`} />
                    <span className="truncate">{f.name}</span>
                    <span className="type-mono ml-auto text-muted">{f.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </nav>

      <div className="shrink-0 border-t border-border-subtle p-3">
        {guest ? (
          <div className="space-y-2 px-1">
            <p className="text-[12px] leading-4 text-muted">Saved in this browser only.</p>
            <Link href="/login" prefetch={false} className="btn-primary h-8 w-full justify-center text-[13px]">
              Sign in
            </Link>
          </div>
        ) : (
          <form action={signOutAction}>
            <button type="submit" className={`${ITEM} w-full`}>
              <SignOutIcon className="shrink-0" />
              Sign out
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
