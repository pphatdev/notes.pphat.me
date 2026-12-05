import type { Metadata } from "next";
import Link from "next/link";
import { LinkRow } from "@/components/link-row";
import { NoteCard } from "@/components/note-card";
import { Searchbar } from "@/components/searchbar";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { linkListSchema, noteListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";

export const metadata: Metadata = { title: "Search" };

const LIMIT = 12;

/** One search across quick notes and quick links (the header search lands here). */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim().slice(0, 200) ?? "";
  const timeZone = await appTimeZone();

  if (!q) {
    return (
      <main className="mx-auto max-w-3xl space-y-6">
        <h1 className="type-display">Search</h1>
        <Searchbar autoFocus />
        <p className="text-muted">Search notes, links, domains, or #tags.</p>
      </main>
    );
  }

  const query = new URLSearchParams({ search: q, limit: String(LIMIT) });
  const [notes, links] = await loadWithSession(`/search?${new URLSearchParams({ q })}`, () =>
    Promise.all([api(`/notes?${query}`, noteListSchema), api(`/links?${query}`, linkListSchema)]),
  );
  const none = !notes.data.length && !links.data.length;

  return (
    <main className="space-y-10">
      <div className="space-y-5">
        <Searchbar defaultValue={q} />
        <div>
          <p className="type-mono mb-1 text-muted">
            {notes.pagination.total + links.pagination.total} results
          </p>
          <h1 className="type-display">“{q}”</h1>
        </div>
      </div>

      {none ? (
        <div className="card px-6 py-12 text-center text-muted">
          No matching notes or links.{" "}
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

      {links.data.length ? (
        <section aria-labelledby="links-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="links-heading" className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">
              Quick links
            </h2>
            {links.pagination.total > LIMIT ? (
              <Link href={`/links?${new URLSearchParams({ q })}`} prefetch={false} className="type-label text-primary hover:underline">
                All {links.pagination.total} links
              </Link>
            ) : null}
          </div>
          <ul className="card divide-y divide-border-subtle">
            {links.data.map((link) => (
              <LinkRow key={link.id} link={link} timeZone={timeZone} />
            ))}
          </ul>
        </section>
      ) : null}

      {notes.data.length ? (
        <section aria-labelledby="notes-heading" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="notes-heading" className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">
              Quick notes
            </h2>
            {notes.pagination.total > LIMIT ? (
              <Link href={`/notes?${new URLSearchParams({ q })}`} prefetch={false} className="type-label text-primary hover:underline">
                All {notes.pagination.total} notes
              </Link>
            ) : null}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {notes.data.map((note) => (
              <li key={note.id}>
                <NoteCard note={note} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
