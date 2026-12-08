import { GOOGLE_SEARCH_URL } from "@/lib/web-search";
import { NotebookIcon, SearchIcon } from "./icons";

const SIDE_BUTTON =
  "h-8 rounded-sm border border-border-subtle px-2.5 text-[13px] font-medium text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong hover:text-on-surface";
/** The home page's pill version. */
const HERO_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-low px-3.5 text-[13px] font-medium text-on-surface-variant transition-colors duration-120 ease-out hover:border-border-strong hover:text-on-surface sm:h-11 sm:px-4";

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

  const hero = target === "google";

  return (
    <form role="search" action={main.action} className="group relative w-full">
      {/* The first submit button is what Enter does. */}
      <button type="submit" tabIndex={-1} className="sr-only">
        {main.label}
      </button>
      <SearchIcon
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-on-surface-variant ${hero ? "left-6 size-5" : "left-5 size-[18px]"}`}
      />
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
        className={
          hero
            ? "field h-14 rounded-full pr-32 pl-15 text-[16px] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.25)] focus:border-primary focus:shadow-[0_0_0_4px_var(--focus-ring)] focus:outline-none sm:h-16"
            : "field h-14 pr-36 pl-13 text-[15px]"
        }
      />
      <div className={`absolute top-1/2 flex -translate-y-1/2 items-center gap-2 ${hero ? "right-2.5" : "right-3"}`}>
        {hero ? null : <kbd className="pointer-events-none h-6 px-2 group-focus-within:opacity-0 [@media(hover:none)]:hidden">⌘K</kbd>}
        <button
          type="submit"
          formAction={other.action}
          title={other.label}
          className={hero ? HERO_BUTTON : SIDE_BUTTON}
        >
          {hero ? <NotebookIcon className="size-4" /> : null}
          {other.text}
        </button>
      </div>
    </form>
  );
}
