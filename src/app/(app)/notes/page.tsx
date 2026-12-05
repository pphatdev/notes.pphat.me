import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, PinIcon, PlusIcon } from "@/components/icons";
import { NoteCard } from "@/components/note-card";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { noteListSchema } from "@/lib/schemas";
import { loadWithSession } from "@/lib/session";
import { createNote } from "../actions";

export const metadata: Metadata = { title: "Quick notes" };

const PAGE_SIZE = 24;

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; pinned?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) ?? "";
  const pinnedOnly = sp.pinned === "1";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const timeZone = await appTimeZone();

  /** Build a /notes URL from the current filters plus overrides. */
  const href = (over: { q?: string; pinned?: boolean; page?: number }) => {
    const p = new URLSearchParams();
    const nextQ = over.q ?? q;
    const nextPinned = over.pinned ?? pinnedOnly;
    const nextPage = over.page ?? 1;
    if (nextQ) p.set("q", nextQ);
    if (nextPinned) p.set("pinned", "1");
    if (nextPage > 1) p.set("page", String(nextPage));
    const s = p.toString();
    return s ? `/notes?${s}` : "/notes";
  };

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (q) query.set("search", q);
  if (pinnedOnly) query.set("pinned", "true");

  const { data, pagination } = await loadWithSession(href({ page }), () => api(`/notes?${query}`, noteListSchema));

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-mono mb-1 text-muted">
            {pagination.total} {pagination.total === 1 ? "note" : "notes"}
          </p>
          <h1 className="type-display">Quick notes</h1>
        </div>
        <form action={createNote}>
          <button type="submit" className="btn-primary">
            <PlusIcon />
            New note
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={href({ pinned: false })} prefetch={false} className="chip" aria-current={!pinnedOnly ? "page" : undefined}>
          All
        </Link>
        <Link href={href({ pinned: true })} prefetch={false} className="chip" aria-current={pinnedOnly ? "page" : undefined}>
          <PinIcon className="size-3.5" />
          Pinned
        </Link>
        {q ? (
          <span className="chip gap-2 border-border-strong pr-1.5 text-on-surface">
            <span className="max-w-48 truncate">“{q}”</span>
            <Link
              href={href({ q: "" })}
              prefetch={false}
              className="grid size-5 place-items-center rounded-full text-muted hover:bg-surface-container hover:text-on-surface"
              aria-label="Clear search"
            >
              ×
            </Link>
          </span>
        ) : null}
      </div>

      {data.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} timeZone={timeZone} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-12 text-center text-muted">
          {q || pinnedOnly ? (
            <>
              No matching notes.{" "}
              <Link href="/notes" prefetch={false} className="text-primary hover:underline">
                Clear filters
              </Link>{" "}
              or capture a new note.
            </>
          ) : (
            <>No quick notes yet. Capture one from Today or press New note.</>
          )}
        </div>
      )}

      {pagination.totalPages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} prefetch={false} className="btn-secondary">
              <ChevronLeftIcon />
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="type-mono text-muted">
            {page} / {pagination.totalPages}
          </span>
          {page < pagination.totalPages ? (
            <Link href={href({ page: page + 1 })} prefetch={false} className="btn-secondary">
              Older
              <ChevronRightIcon />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
