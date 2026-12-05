import { SearchIcon } from "./icons";

/**
 * The spotlight search across notes and links (submits to /search?q=).
 * Focus with ⌘K or /. A plain GET form, so it works before hydration.
 */
export function Searchbar({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form role="search" action="/search" className="group relative w-full">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-on-surface-variant" />
      <input
        key={defaultValue}
        id="search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search notes, links, domains, or #tags…"
        aria-label="Search notes and links"
        autoComplete="off"
        autoFocus={autoFocus}
        className="field h-14 rounded-[12px] pr-16 pl-13 text-[15px]"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-4 h-6 -translate-y-1/2 px-2 group-focus-within:opacity-0 [@media(hover:none)]:hidden">
        ⌘K
      </kbd>
    </form>
  );
}
