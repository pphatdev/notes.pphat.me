import { GOOGLE_SEARCH_URL } from "@/lib/web-search";
import { SearchIcon } from "./icons";

const SIDE_BUTTON =
  "h-8 rounded-sm border border-border-subtle px-2.5 text-[13px] font-medium text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong hover:text-on-surface";

const TARGETS = {
  google: { action: GOOGLE_SEARCH_URL, placeholder: "Search Google…", label: "Search Google" },
  notes: { action: "/search", placeholder: "Search notes, bookmarks, domains, or #tags…", label: "Search notes and bookmarks" },
} as const;

/**
 * The search bar. `google` (the home page, i.e. the new tab): Enter searches Google, and the
 * Notes button searches your notes and bookmarks. `notes` (the search page): the other way
 * round. Focus with ⌘K or /. A plain GET form, so both work before hydration.
 */
export function Searchbar({
  defaultValue = "",
  autoFocus = false,
  target = "notes",
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  target?: keyof typeof TARGETS;
}) {
  const main = TARGETS[target];
  const other = target === "google" ? { ...TARGETS.notes, text: "Notes" } : { ...TARGETS.google, text: "Google" };

  return (
    <form role="search" action={main.action} className="group relative w-full">
      {/* The first submit button is what Enter does. */}
      <button type="submit" tabIndex={-1} className="sr-only">
        {main.label}
      </button>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-on-surface-variant" />
      <input
        key={defaultValue}
        id="search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={main.placeholder}
        aria-label={main.label}
        autoComplete="off"
        autoFocus={autoFocus}
        className="field h-14 pr-36 pl-13 text-[15px]"
      />
      <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-2">
        <kbd className="pointer-events-none h-6 px-2 group-focus-within:opacity-0 [@media(hover:none)]:hidden">⌘K</kbd>
        <button type="submit" formAction={other.action} title={other.label} className={SIDE_BUTTON}>
          {other.text}
        </button>
      </div>
    </form>
  );
}
