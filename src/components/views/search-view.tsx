import Link from "next/link";
import type { AppActions } from "@/lib/app-actions";
import type { Link as SavedLink, Note } from "@/lib/schemas";
import { googleSearchUrl } from "@/lib/web-search";
import { LinkRow } from "../link-row";
import { NoteCard } from "../note-card";
import { Searchbar } from "../searchbar";
import { GradientTitle } from "../gradient-title";

export const SEARCH_LIMIT = 12;

/** Search with no query yet. */
export function SearchStartView() {
  return (
    <main className="max-w-3xl space-y-6">
      <h1 className="type-display">
        <GradientTitle text="Search" />
      </h1>
      <Searchbar autoFocus />
      <p className="text-muted">Search notes, bookmarks, domains, or #tags.</p>
    </main>
  );
}

/** One search across quick notes and quick links (the header search lands here). */
export function SearchView({
  q,
  notes,
  notesTotal,
  links,
  linksTotal,
  timeZone,
  actions,
  guest,
}: {
  q: string;
  notes: Note[];
  notesTotal: number;
  links: SavedLink[];
  linksTotal: number;
  timeZone: string;
  actions: AppActions;
  guest: boolean;
}) {
  const none = !notes.length && !links.length;

  return (
    <main className="space-y-10">
      <div className="space-y-5">
        <Searchbar defaultValue={q} />
        <div>
          <p className="type-mono mb-1 text-muted">{notesTotal + linksTotal} results</p>
          <h1 className="type-display">“{q}”</h1>
          <a href={googleSearchUrl(q)} className="type-label mt-2 inline-block text-primary hover:underline">
            Search Google for “{q}”
          </a>
        </div>
      </div>

      {none ? (
        <div className="card px-6 py-12 text-center text-muted">
          No matching notes or bookmarks.{" "}
          <Link href="/search" prefetch={false} className="text-primary hover:underline">
            Clear search
          </Link>{" "}
          or{" "}
          <Link href="/?focus=note" prefetch={false} className="text-primary hover:underline">
            capture a new note
          </Link>
          .
        </div>
      ) : null}

      {links.length ? (
        <section aria-labelledby="links-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="links-heading" className="text-[22px] leading-7 font-bold tracking-tight">
              Bookmarks
            </h2>
            {linksTotal > SEARCH_LIMIT ? (
              <Link href={`/links?${new URLSearchParams({ q })}`} prefetch={false} className="type-label text-primary hover:underline">
                All {linksTotal} bookmarks
              </Link>
            ) : null}
          </div>
          <ul className="card divide-y divide-border-subtle">
            {links.map((link) => (
              <LinkRow key={link.id} link={link} timeZone={timeZone} actions={actions} guest={guest} />
            ))}
          </ul>
        </section>
      ) : null}

      {notes.length ? (
        <section aria-labelledby="notes-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="notes-heading" className="text-[22px] leading-7 font-bold tracking-tight">
              Quick notes
            </h2>
            {notesTotal > SEARCH_LIMIT ? (
              <Link href={`/notes?${new URLSearchParams({ q })}`} prefetch={false} className="type-label text-primary hover:underline">
                All {notesTotal} notes
              </Link>
            ) : null}
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteCard note={note} timeZone={timeZone} actions={actions} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
