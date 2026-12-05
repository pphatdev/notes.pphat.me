import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import { noteDisplayTitle } from "@/lib/notes";
import { noteListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { createNote } from "../actions";

export const metadata: Metadata = { title: "Notes" };

const PAGE_SIZE = 20;
const updatedFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; focus?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) ?? "";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (q) query.set("search", q);
  const self = new URLSearchParams({ ...(q ? { q } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();

  const { data, pagination } = await loadWithSession(`/notes${self ? `?${self}` : ""}`, () =>
    api(`/notes?${query}`, noteListSchema),
  );
  const pageHref = (p: number) => `/notes?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <main>
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <form action={createNote} className="ml-auto">
          <button type="submit" className="btn-primary text-sm">
            New note
          </button>
        </form>
      </div>

      <form role="search" className="mb-4">
        <input
          id="search"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search notes (press /)"
          autoFocus={sp.focus === "search"}
          className="field"
        />
      </form>

      {data.length ? (
        <ul className="divide-y divide-border">
          {data.map((note) => (
            <li key={note.id}>
              <Link href={`/notes/${note.id}`} prefetch={false} className="flex items-baseline gap-3 py-3 hover:text-accent">
                <span className="min-w-0 flex-1 truncate">
                  {note.pinned ? <span aria-label="Pinned">📌 </span> : null}
                  {noteDisplayTitle(note)}
                </span>
                <time dateTime={note.updatedAt} className="shrink-0 text-xs text-muted">
                  {updatedFormat.format(new Date(note.updatedAt))}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-sm text-muted">{q ? `No notes match “${q}”.` : "No notes yet."}</p>
      )}

      {pagination.totalPages > 1 ? (
        <nav className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} prefetch={false} className="btn-ghost">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} of {pagination.totalPages}
          </span>
          {page < pagination.totalPages ? (
            <Link href={pageHref(page + 1)} prefetch={false} className="btn-ghost">
              Older →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
