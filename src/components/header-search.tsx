"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SearchIcon } from "./icons";

/**
 * Global search (submits to /notes?q=). Focus with ⌘K or /. Keeps the current
 * query and pinned filter when used on the notes page.
 */
export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const onNotes = pathname === "/notes";
  const q = onNotes ? (params.get("q") ?? "") : "";
  const pinned = onNotes && params.get("pinned") === "1";

  return (
    <form role="search" action="/notes" className="group relative w-full">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      {pinned ? <input type="hidden" name="pinned" value="1" /> : null}
      <input
        key={q}
        id="search"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search quick notes"
        aria-label="Search quick notes"
        autoComplete="off"
        className="field h-10 pr-14 pl-9"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 group-focus-within:opacity-0 [@media(hover:none)]:hidden">
        ⌘K
      </kbd>
    </form>
  );
}
